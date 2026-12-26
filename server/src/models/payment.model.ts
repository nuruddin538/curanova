import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export const PAYMENT_PROVIDER = {
  SSLCOMMERZ: "sslcommerz",
  BKASH: "bkash",
} as const;

export const PAYMENT_RECORD_STATUS = {
  INITIATED: "initiated",
  PENDING: "pending",
  PAID: "paid",
  FAILED: "failed",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
} as const;

export interface IPayment {
  appointmentId: mongoose.Types.ObjectId;
  patientId: mongoose.Types.ObjectId;

  provider: (typeof PAYMENT_PROVIDER)[keyof typeof PAYMENT_PROVIDER];

  tranId: string;
  valId?: string;
  bankTranId?: string;

  bookingReference: string;

  amountMinor: number;
  currency: "BDT";

  status: (typeof PAYMENT_RECORD_STATUS)[keyof typeof PAYMENT_RECORD_STATUS];

  receiptNumber?: string;

  paidAt?: Date;
  failedAt?: Date;
  cancelledAt?: Date;
  refundedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

export type PaymentDocument = HydratedDocument<IPayment>;

const paymentSchema = new Schema<IPayment>(
  {
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      index: true,
    },

    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    provider: {
      type: String,
      enum: Object.values(PAYMENT_PROVIDER),
      required: true,
    },

    tranId: {
      type: String,
      required: true,
      trim: true,
    },

    valId: {
      type: String,
      trim: true,
    },

    bankTranId: {
      type: String,
      trim: true,
      maxlength: 150,
    },

    bookingReference: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 50,
      index: true,
    },

    amountMinor: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Payment amount must be a safe integer.",
      },
    },

    currency: {
      type: String,
      enum: ["BDT"],
      default: "BDT",
      required: true,
    },

    status: {
      type: String,
      enum: Object.values(PAYMENT_RECORD_STATUS),
      default: PAYMENT_RECORD_STATUS.INITIATED,
      required: true,
      index: true,
    },

    receiptNumber: {
      type: String,
      trim: true,
    },

    paidAt: Date,
    failedAt: Date,
    cancelledAt: Date,
    refundedAt: Date,
  },
  {
    timestamps: true,
    collection: "payments",
    versionKey: false,
  }
);

paymentSchema.index({ provider: 1, tranId: 1 }, { unique: true });

paymentSchema.index({
  patientId: 1,
  createdAt: -1,
});

const Payment: Model<IPayment> =
  mongoose.models.Payment || mongoose.model<IPayment>("Payment", paymentSchema);

export default Payment;
