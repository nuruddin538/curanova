import mongoose, { Schema } from "mongoose";

export interface IPlatformSetting {
  key: string;
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  supportAddress: string;
  supportHours: string;
  healthDisclaimer: string;
  bookingPolicy: string;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const platformSettingSchema = new Schema<IPlatformSetting>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "platform",
      immutable: true,
    },
    platformName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      default: "CuraNova",
    },
    supportEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      default: "support@curanova.com",
    },
    supportPhone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "",
    },
    supportAddress: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    supportHours: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "Monday - Saturday, 9:00 AM - 6:00 PM",
    },
    healthDisclaimer: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
      default:
        "CuraNova provides healthcare information and appointment booking services. Information provided through the platform is not a substitute for professional medical advice, diagnosis, or treatment. In an emergency, contact your local emergency services.",
    },
    bookingPolicy: {
      type: String,
      trim: true,
      maxlength: 2000,
      default:
        "Appointment availability and cancellation are subject to the policies of the selected healthcare provider.",
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: undefined,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "platform_settings",
  }
);

const PlatformSetting =
  mongoose.models.PlatformSetting ||
  mongoose.model<IPlatformSetting>("PlatformSetting", platformSettingSchema);

export default PlatformSetting;
