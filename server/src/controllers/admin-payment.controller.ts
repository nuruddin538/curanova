import type { RequestHandler } from "express";
import mongoose from "mongoose";

import Payment, {
  PAYMENT_PROVIDER,
  PAYMENT_RECORD_STATUS,
  type IPayment,
} from "../models/payment.model.js";

const PAYMENT_STATUSES = Object.values(PAYMENT_RECORD_STATUS);
const PAYMENT_PROVIDERS = Object.values(PAYMENT_PROVIDER);

interface AdminPaymentFilter {
  status?: IPayment["status"];
  provider?: IPayment["provider"];
  $or?: Array<{
    tranId?: RegExp;
    receiptNumber?: RegExp;
    valId?: RegExp;
  }>;
}

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "An unexpected error occurred.";

export const getAdminPayments: RequestHandler = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const status = typeof req.query.status === "string" ? req.query.status : "";

    const provider =
      typeof req.query.provider === "string" ? req.query.provider : "";

    const filter: AdminPaymentFilter = {};

    if (
      status &&
      PAYMENT_STATUSES.includes(status as (typeof PAYMENT_STATUSES)[number])
    ) {
      filter.status = status as IPayment["status"];
    }

    if (
      provider &&
      PAYMENT_PROVIDERS.includes(provider as (typeof PAYMENT_PROVIDERS)[number])
    ) {
      filter.provider = provider as IPayment["provider"];
    }

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const searchRegex = new RegExp(escapedSearch, "i");

      filter.$or = [
        { tranId: searchRegex },
        { receiptNumber: searchRegex },
        { valId: searchRegex },
      ];
    }

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate({
          path: "patientId",
          select: "name email phoneNumber",
        })
        .populate({
          path: "appointmentId",
          select:
            "bookingReference appointmentDate status paymentStatus consultationMode consultationFee currency",
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Payment.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: "Payments retrieved successfully.",
      data: {
        payments,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve payments.",
      error: getErrorMessage(error),
    });
  }
};

export const getAdminPaymentDetails: RequestHandler = async (req, res) => {
  try {
    const rawPaymentId = req.params.paymentId;

    const paymentId = Array.isArray(rawPaymentId)
      ? rawPaymentId[0]
      : rawPaymentId;

    if (
      typeof paymentId !== "string" ||
      !mongoose.Types.ObjectId.isValid(paymentId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid payment ID.",
      });
      return;
    }

    const payment = await Payment.findById(paymentId)
      .populate({
        path: "patientId",
        select: "name email phoneNumber",
      })
      .populate({
        path: "appointmentId",
        select:
          "bookingReference appointmentDate status paymentStatus consultationMode consultationFee currency symptoms patientNotes",
      })
      .lean();

    if (!payment) {
      res.status(404).json({
        success: false,
        message: "Payment not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Payment details retrieved successfully.",
      data: payment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve payment details.",
      error: getErrorMessage(error),
    });
  }
};
