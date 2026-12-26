import type { RequestHandler } from "express";

import { env } from "../../config/env.js";
import { USER_ROLES } from "../../config/constants.js";
import type { AuthenticatedUser } from "../../middlewares/auth.middleware.js";

import {
  initiateSslCommerzPayment,
  markSslCommerzPaymentResult,
  PaymentError,
  verifySslCommerzPayment,
} from "./payment.service.js";

function clientResultUrl(
  result: "success" | "fail" | "cancel",
  transactionId?: string
) {
  const url = new URL(`/payment/${result}`, env.CLIENT_URL);

  if (transactionId) {
    url.searchParams.set("tran_id", transactionId);
  }

  return url.toString();
}

export const initiatePayment: RequestHandler = async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthenticatedUser | undefined;

    if (!authUser?.profileId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (authUser.role !== USER_ROLES.PATIENT) {
      res.status(403).json({
        success: false,
        message: "Only patients can pay for appointments.",
      });
      return;
    }

    const appointmentId =
      typeof req.body?.appointmentId === "string" ? req.body.appointmentId : "";

    if (!appointmentId) {
      res.status(400).json({
        success: false,
        message: "Appointment ID is required.",
      });
      return;
    }

    const result = await initiateSslCommerzPayment(
      authUser.profileId,
      appointmentId
    );

    res.status(201).json({
      success: true,
      message: "Payment session created.",
      data: result,
    });
  } catch (error) {
    if (error instanceof PaymentError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
};

export const sslCommerzSuccess: RequestHandler = async (req, res) => {
  const transactionId = String(req.body?.tran_id || req.query.tran_id || "");

  try {
    await verifySslCommerzPayment({
      tran_id: transactionId,
      val_id: String(req.body?.val_id || req.query.val_id || ""),
      status: String(req.body?.status || req.query.status || ""),
    });

    res.redirect(303, clientResultUrl("success", transactionId));
  } catch (error) {
    console.error("SSLCommerz success callback validation failed:", error);

    res.redirect(303, clientResultUrl("fail", transactionId));
  }
};

export const sslCommerzFail: RequestHandler = async (req, res) => {
  const transactionId = String(req.body?.tran_id || req.query.tran_id || "");

  try {
    await markSslCommerzPaymentResult({ tran_id: transactionId }, "failed");
  } catch (error) {
    console.error("SSLCommerz fail callback error:", error);
  }

  res.redirect(303, clientResultUrl("fail", transactionId));
};

export const sslCommerzCancel: RequestHandler = async (req, res) => {
  const transactionId = String(req.body?.tran_id || req.query.tran_id || "");

  try {
    await markSslCommerzPaymentResult({ tran_id: transactionId }, "cancelled");
  } catch (error) {
    console.error("SSLCommerz cancel callback error:", error);
  }

  res.redirect(303, clientResultUrl("cancel", transactionId));
};

export const sslCommerzIpn: RequestHandler = async (req, res) => {
  try {
    const payload = {
      tran_id: String(req.body?.tran_id || ""),
      val_id: String(req.body?.val_id || ""),
      status: String(req.body?.status || ""),
    };

    if (!payload.tran_id || !payload.val_id) {
      res.status(400).json({
        success: false,
        message: "Invalid IPN payload.",
      });
      return;
    }

    await verifySslCommerzPayment(payload);

    res.status(200).json({
      success: true,
      message: "IPN verified.",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "IPN verification failed.";

    res.status(error instanceof PaymentError ? error.statusCode : 400).json({
      success: false,
      message,
    });
  }
};
