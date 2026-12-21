import { model, models, Schema, type HydratedDocument } from "mongoose";

// Clinic address interface
export interface IClinicAddress {
  street: string;
  area?: string;
  city: string;
  district: string;
  postalCode?: string;
  country: string;
}

// Clinic contact interface
export interface IClinicContact {
  phone: string;
  email?: string;
  website?: string;
}

// Opening hours interface
export interface IOpeningHours {
  day:
    | "monday"
    | "tuesday"
    | "wednesday"
    | "thursday"
    | "friday"
    | "saturday"
    | "sunday";

  isOpen: boolean;
  openTime?: string;
  closeTime?: string;
}

// Clinic interface
export interface IClinic {
  name: string;
  slug: string;
  description: string;

  logo?: string;
  coverImage?: string;

  address: IClinicAddress;
  contact: IClinicContact;

  facilities: string[];
  openingHours: IOpeningHours[];

  verificationStatus: "pending" | "approved" | "rejected";

  reviewedBy?: Schema.Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;

  isActive: boolean;
}

export type ClinicDocument = HydratedDocument<IClinic>;

// Address Schema
const clinicAddressSchema = new Schema<IClinicAddress>(
  {
    street: {
      type: String,
      required: true,
      trim: true,
    },

    area: {
      type: String,
      trim: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    district: {
      type: String,
      required: true,
      trim: true,
    },

    postalCode: {
      type: String,
      trim: true,
    },

    country: {
      type: String,
      required: true,
      trim: true,
      default: "Bangladesh",
    },
  },
  {
    _id: false,
  }
);

// Contact Schema
const clinicContactSchema = new Schema<IClinicContact>(
  {
    phone: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
    },

    website: {
      type: String,
      trim: true,
    },
  },
  {
    _id: false,
  }
);

// Opening Hours Schema
const openingHoursSchema = new Schema<IOpeningHours>(
  {
    day: {
      type: String,
      required: true,
      enum: [
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
      ],
    },

    isOpen: {
      type: Boolean,
      required: true,
      default: true,
    },

    openTime: {
      type: String,
      trim: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },

    closeTime: {
      type: String,
      trim: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
  },
  {
    _id: false,
  }
);

// Clinic Schema
const clinicSchema = new Schema<IClinic>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 170,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    logo: {
      type: String,
      trim: true,
    },

    coverImage: {
      type: String,
      trim: true,
    },

    address: {
      type: clinicAddressSchema,
      required: true,
    },

    contact: {
      type: clinicContactSchema,
      required: true,
    },

    facilities: {
      type: [String],
      default: [],
    },

    openingHours: {
      type: [openingHoursSchema],
      default: [],
    },

    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      required: true,
    },

    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    reviewedAt: {
      type: Date,
    },

    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "clinics",
  }
);

// Search and filtering indexes
clinicSchema.index({
  "address.city": 1,
  verificationStatus: 1,
  isActive: 1,
});

clinicSchema.index({
  name: "text",
  description: "text",
});

// Prevent model recompilation
const Clinic = models.Clinic || model<IClinic>("Clinic", clinicSchema);

export default Clinic;
