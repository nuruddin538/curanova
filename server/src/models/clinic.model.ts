import mongoose, {
  Schema,
  Types,
  type HydratedDocument,
  type Model,
} from "mongoose";

// ============================================
// TYPES
// ============================================

export interface IClinicAddress {
  street: string;
  area?: string;
  city: string;
  district: string;
  postalCode?: string;
  country: string;
}

export interface IClinicContact {
  phone: string;
  email?: string;
  website?: string;
}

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

  /** Internal User profile IDs authorized to manage this clinic. */
  operatorIds: Types.ObjectId[];

  verificationStatus: "pending" | "approved" | "rejected";

  reviewedBy?: Schema.Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;

  isActive: boolean;

  createdAt: Date;
  updatedAt: Date;
}

export type ClinicDocument = HydratedDocument<IClinic>;

// ============================================
// REGEX
// ============================================

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

// ============================================
// ADDRESS SCHEMA
// ============================================

const clinicAddressSchema = new Schema<IClinicAddress>(
  {
    street: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    area: {
      type: String,
      trim: true,
      maxlength: 150,
    },

    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    district: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    postalCode: {
      type: String,
      trim: true,
      maxlength: 20,
    },

    country: {
      type: String,
      required: true,
      trim: true,
      default: "Bangladesh",
      maxlength: 100,
    },
  },
  {
    _id: false,
  }
);

// ============================================
// CONTACT SCHEMA
// ============================================

const clinicContactSchema = new Schema<IClinicContact>(
  {
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },

    website: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
  },
  {
    _id: false,
  }
);

// ============================================
// OPENING HOURS SCHEMA
// ============================================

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
      match: [TIME_REGEX, "Opening time must be in HH:mm format."],
    },

    closeTime: {
      type: String,
      trim: true,
      match: [TIME_REGEX, "Closing time must be in HH:mm format."],
    },
  },
  {
    _id: false,
  }
);

// ============================================
// CLINIC SCHEMA
// ============================================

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
      maxlength: 2048,
    },

    coverImage: {
      type: String,
      trim: true,
      maxlength: 2048,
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

    operatorIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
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
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "clinics",
  }
);

// ============================================
// INDEXES
// ============================================

// Unique clinic slug
clinicSchema.index(
  { slug: 1 },
  {
    unique: true,
    name: "unique_clinic_slug",
  }
);

// Operator-to-clinic authorization lookup
clinicSchema.index({ operatorIds: 1, verificationStatus: 1, isActive: 1 });

// Clinic search and filtering
clinicSchema.index({
  "address.city": 1,
  verificationStatus: 1,
  isActive: 1,
});

// Text search
clinicSchema.index({
  name: "text",
  description: "text",
});

// ============================================
// MODEL
// ============================================

const Clinic: Model<IClinic> =
  (mongoose.models.Clinic as Model<IClinic> | undefined) ??
  mongoose.model<IClinic>("Clinic", clinicSchema);

export default Clinic;
