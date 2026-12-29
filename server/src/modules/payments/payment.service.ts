import { randomUUID } from "node:crypto";
import { Types } from "mongoose";

import Appointment, {
  APPOINTMENT_PAYMENT_STATUS,
  APPOINTMENT_STATUS,
} from "../../models/appointment.model.js";

import Payment, {
  PAYMENT_PROVIDER,
  PAYMENT_RECORD_STATUS,
} from "../../models/payment.model.js";

import User from "../../models/user.model.js";
import { env } from "../../config/env.js";

const SANDBOX_GATEWAY = "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";

const LIVE_GATEWAY = "https://securepay.sslcommerz.com/gwprocess/v4/api.php";

const SANDBOX_VALIDATOR =
  "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";

const LIVE_VALIDATOR =
  "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php";

export class PaymentError extends Error {
  constructor(message: string, public readonly statusCode = 400) {
    super(message);
    this.name = "PaymentError";
  }
}

function gatewayConfig() {
  if (!env.SSL_STORE_ID || !env.SSL_STORE_PASSWORD || !env.API_PUBLIC_URL) {
    throw new PaymentError("SSLCommerz is not configured on the server.", 503);
  }

  return {
    storeId: env.SSL_STORE_ID,
    storePassword: env.SSL_STORE_PASSWORD,

    apiUrl: env.SSL_IS_LIVE ? LIVE_GATEWAY : SANDBOX_GATEWAY,

    validatorUrl: env.SSL_IS_LIVE ? LIVE_VALIDATOR : SANDBOX_VALIDATOR,

    apiPublicUrl: env.API_PUBLIC_URL.replace(/\/$/, ""),
  };
}

function takaToMinor(amount: number): number {
  return Math.round(amount * 100);
}

function amountMatches(
  gatewayAmount: string | number,
  expectedMinor: number
): boolean {
  const amount = Number(gatewayAmount);

  return Number.isFinite(amount) && Math.round(amount * 100) === expectedMinor;
}

export async function initiateSslCommerzPayment(
  patientId: string,
  appointmentId: string
) {
  if (
    !Types.ObjectId.isValid(patientId) ||
    !Types.ObjectId.isValid(appointmentId)
  ) {
    throw new PaymentError("Invalid appointment information.", 400);
  }

  const config = gatewayConfig();

  const appointment = await Appointment.findOne({
    _id: appointmentId,
    patientId,
  }).exec();

  if (!appointment) {
    throw new PaymentError("Appointment not found.", 404);
  }

  if (
    appointment.status === APPOINTMENT_STATUS.CANCELLED ||
    appointment.status === APPOINTMENT_STATUS.REJECTED
  ) {
    throw new PaymentError("This appointment cannot be paid.", 409);
  }

  if (appointment.paymentStatus === APPOINTMENT_PAYMENT_STATUS.PAID) {
    throw new PaymentError("This appointment has already been paid.", 409);
  }

  if (
    !Number.isFinite(appointment.consultationFee) ||
    appointment.consultationFee <= 0
  ) {
    throw new PaymentError(
      "This appointment has an invalid consultation fee.",
      400
    );
  }

  const patient = await User.findById(patientId)
    .select("name email phoneNumber")
    .lean()
    .exec();

  const amountMinor = takaToMinor(appointment.consultationFee);

  // SSLCommerz BDT transaction range: BDT 10 - BDT 500,000.
  if (amountMinor < 1000 || amountMinor > 50000000) {
    throw new PaymentError(
      "SSLCommerz supports payments between BDT 10 and BDT 500,000.",
      400
    );
  }

  const pendingPayment = await Payment.findOne({
    appointmentId: appointment._id,
    status: {
      $in: [PAYMENT_RECORD_STATUS.INITIATED, PAYMENT_RECORD_STATUS.PENDING],
    },
  })
    .sort({ createdAt: -1 })
    .exec();

  if (
    pendingPayment &&
    Date.now() - pendingPayment.createdAt.getTime() < 20 * 60 * 1000
  ) {
    throw new PaymentError(
      "A payment attempt is already in progress. Please wait or finish the existing checkout.",
      409
    );
  }

  if (pendingPayment) {
    pendingPayment.status = PAYMENT_RECORD_STATUS.FAILED;
    pendingPayment.failedAt = new Date();
    await pendingPayment.save();
  }

  const tranId = `CN${Date.now()}${randomUUID()
    .replace(/-/g, "")
    .slice(0, 12)
    .toUpperCase()}`;

  const payment = await Payment.create({
    appointmentId: appointment._id,
    patientId: appointment.patientId,
    provider: PAYMENT_PROVIDER.SSLCOMMERZ,
    tranId,
    bookingReference: appointment.bookingReference,
    amountMinor,
    currency: "BDT",
    status: PAYMENT_RECORD_STATUS.INITIATED,
  });

  try {
    const form = new URLSearchParams({
      store_id: config.storeId,
      store_passwd: config.storePassword,

      total_amount: (amountMinor / 100).toFixed(2),
      currency: "BDT",
      tran_id: tranId,

      success_url: `${config.apiPublicUrl}/api/v1/payments/sslcommerz/success`,
      fail_url: `${config.apiPublicUrl}/api/v1/payments/sslcommerz/fail`,
      cancel_url: `${config.apiPublicUrl}/api/v1/payments/sslcommerz/cancel`,
      ipn_url: `${config.apiPublicUrl}/api/v1/payments/sslcommerz/ipn`,

      cus_name: patient?.name || "CuraNova Patient",
      cus_email: patient?.email || "patient@curanova.com",
      cus_add1: "Bangladesh",
      cus_city: "Chattogram",
      cus_country: "Bangladesh",
      cus_phone: patient?.phoneNumber || "01700000000",

      shipping_method: "NO",

      product_name: `CuraNova appointment ${appointment.bookingReference}`,
      product_category: "Healthcare consultation",
      product_profile: "general",

      value_a: appointment._id.toString(),
      value_b: payment._id.toString(),
      value_c: appointment.bookingReference,
    });

    const response = await fetch(config.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
      signal: AbortSignal.timeout(20000),
    });

    const gateway = (await response.json()) as {
      status?: string;
      GatewayPageURL?: string;
      failedreason?: string;
    };

    if (
      !response.ok ||
      gateway.status !== "SUCCESS" ||
      !gateway.GatewayPageURL
    ) {
      throw new Error(
        gateway.failedreason || "SSLCommerz did not return a checkout URL."
      );
    }

    payment.status = PAYMENT_RECORD_STATUS.PENDING;
    await payment.save();

    appointment.paymentId = payment._id;
    appointment.transactionId = tranId;
    appointment.paymentStatus = APPOINTMENT_PAYMENT_STATUS.PENDING;

    await appointment.save();

    return {
      paymentId: payment._id.toString(),
      transactionId: tranId,
      gatewayUrl: gateway.GatewayPageURL,
    };
  } catch (error) {
    payment.status = PAYMENT_RECORD_STATUS.FAILED;
    payment.failedAt = new Date();

    await payment.save();

    throw new PaymentError(
      error instanceof Error
        ? error.message
        : "Unable to start SSLCommerz checkout.",
      502
    );
  }
}

interface GatewayCallback {
  tran_id?: string;
  val_id?: string;
  status?: string;
}

async function validateWithGateway(valId: string) {
  const config = gatewayConfig();

  const url = new URL(config.validatorUrl);

  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", config.storeId);
  url.searchParams.set("store_passwd", config.storePassword);
  url.searchParams.set("format", "json");

  const response = await fetch(url, {
    method: "GET",
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    throw new PaymentError("Could not validate payment with SSLCommerz.", 502);
  }

  return (await response.json()) as {
    status?: string;
    tran_id?: string;
    val_id?: string;
    amount?: string;
    currency?: string;
    currency_type?: string;
    bank_tran_id?: string;
  };
}

export async function verifySslCommerzPayment(payload: GatewayCallback) {
  if (!payload.tran_id || !payload.val_id) {
    throw new PaymentError("Missing gateway transaction validation data.", 400);
  }

  const payment = await Payment.findOne({
    provider: PAYMENT_PROVIDER.SSLCOMMERZ,
    tranId: payload.tran_id,
  }).exec();

  if (!payment) {
    throw new PaymentError("Payment transaction was not found.", 404);
  }

  // Idempotency: repeated callbacks must not create another payment.
  if (payment.status === PAYMENT_RECORD_STATUS.PAID) {
    return payment;
  }

  const verified = await validateWithGateway(payload.val_id);

  if (verified.status !== "VALID" && verified.status !== "VALIDATED") {
    throw new PaymentError(
      "SSLCommerz could not verify this transaction.",
      400
    );
  }

  if (
    verified.tran_id !== payment.tranId ||
    !amountMatches(verified.amount ?? "", payment.amountMinor)
  ) {
    throw new PaymentError(
      "Payment transaction or amount verification failed.",
      400
    );
  }

  if ((verified.currency_type || verified.currency) !== "BDT") {
    throw new PaymentError("Payment currency verification failed.", 400);
  }

  const now = new Date();

  const updated = await Payment.findOneAndUpdate(
    {
      _id: payment._id,
      status: { $ne: PAYMENT_RECORD_STATUS.PAID },
    },
    {
      $set: {
        status: PAYMENT_RECORD_STATUS.PAID,
        valId: verified.val_id || payload.val_id,

        ...(verified.bank_tran_id ? { bankTranId: verified.bank_tran_id } : {}),

        paidAt: now,
        receiptNumber: `CNR-${payment.tranId}`,
      },
    },
    { returnDocument: "after" }
  ).exec();

  if (updated) {
    await Appointment.findOneAndUpdate(
      {
        _id: payment.appointmentId,
        patientId: payment.patientId,
        paymentStatus: {
          $ne: APPOINTMENT_PAYMENT_STATUS.PAID,
        },
      },
      {
        $set: {
          paymentId: payment._id,
          transactionId: payment.tranId,
          paymentStatus: APPOINTMENT_PAYMENT_STATUS.PAID,
          status: APPOINTMENT_STATUS.CONFIRMED,
          confirmedAt: now,
        },
      }
    ).exec();

    return updated;
  }

  return (await Payment.findById(payment._id).exec())!;
}

async function queryGatewayTransactionStatus(tranId: string) {
  const config = gatewayConfig();

  const url = new URL(
    "merchantTransIDvalidationAPI.php",
    config.validatorUrl.replace(/validationserverAPI\.php$/, "")
  );

  url.searchParams.set("tran_id", tranId);
  url.searchParams.set("store_id", config.storeId);
  url.searchParams.set("store_passwd", config.storePassword);
  url.searchParams.set("v", "1");
  url.searchParams.set("format", "json");

  const response = await fetch(url, {
    method: "GET",
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    throw new PaymentError(
      "Could not query transaction status with SSLCommerz.",
      502
    );
  }

  const result = (await response.json()) as {
    APIConnect?: string;
    element?: Array<{
      tran_id?: string;
      status?: string;
    }>;
  };

  if (result.APIConnect !== "DONE") {
    throw new PaymentError(
      "SSLCommerz transaction query was not authenticated.",
      502
    );
  }

  return (
    result.element?.find((item) => item.tran_id === tranId)?.status ?? null
  );
}

export async function markSslCommerzPaymentResult(
  payload: GatewayCallback,
  result: "failed" | "cancelled"
) {
  if (!payload.tran_id) {
    throw new PaymentError("Missing transaction ID.", 400);
  }

  const payment = await Payment.findOne({
    provider: PAYMENT_PROVIDER.SSLCOMMERZ,
    tranId: payload.tran_id,
  }).exec();

  if (!payment) {
    throw new PaymentError("Payment transaction was not found.", 404);
  }

  if (payment.status === PAYMENT_RECORD_STATUS.PAID) {
    return payment;
  }

  // Verify the final transaction status with SSLCommerz.
  const gatewayStatus = await queryGatewayTransactionStatus(payload.tran_id);

  if (gatewayStatus !== "FAILED") {
    throw new PaymentError(
      "SSLCommerz has not confirmed a failed or cancelled transaction yet.",
      409
    );
  }

  const now = new Date();

  const status =
    result === "failed"
      ? PAYMENT_RECORD_STATUS.FAILED
      : PAYMENT_RECORD_STATUS.CANCELLED;

  const updated = await Payment.findOneAndUpdate(
    {
      _id: payment._id,
      status: {
        $in: [PAYMENT_RECORD_STATUS.INITIATED, PAYMENT_RECORD_STATUS.PENDING],
      },
    },
    {
      $set:
        result === "failed"
          ? {
              status,
              failedAt: now,
            }
          : {
              status,
              cancelledAt: now,
            },
    },
    { returnDocument: "after" }
  ).exec();

  await Appointment.findOneAndUpdate(
    {
      _id: payment.appointmentId,
      patientId: payment.patientId,
      paymentStatus: {
        $ne: APPOINTMENT_PAYMENT_STATUS.PAID,
      },
    },
    {
      $set: {
        paymentId: payment._id,
        transactionId: payment.tranId,
        paymentStatus:
          result === "failed"
            ? APPOINTMENT_PAYMENT_STATUS.FAILED
            : APPOINTMENT_PAYMENT_STATUS.UNPAID,
      },
    }
  ).exec();

  return updated || payment;
}
