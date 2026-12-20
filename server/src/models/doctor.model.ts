import { model, models, Schema, Types, type HydratedDocument } from "mongoose";

import {
  DOCTOR_VERIFICATION_STATUS,
  CONSULTATION_MODE,
} from "../config/constants.js";

// Qualification interface
export interface IQualification {
  degree: string;
  institution: string;
  passingYear?: number;
}

// Verification document interface
export interface IVerificationDocument {
  documentType: string;
  documentUrl: string;
  uploadedAt: Date;
}

// Consultation fee interface
export interface IConsultationFees {
  online: number;
  inPerson: number;
}

// Doctor interface
export interface IDoctor {
  userId: Types.ObjectId;

  departmentIds: Types.ObjectId[];
  clinicIds: Types.ObjectId[];

  professionalTitle: string;
  qualifications: IQualification[];

  licenseNumber: string;
  licenseCountry: string;

  experienceYears: number;
  consultationFees: IConsultationFees;

  consultationModes: ("online" | "in-person")[];

  languages: string[];

  verificationDocuments: IVerificationDocument[];
  verificationStatus: "pending" | "approved" | "rejected";

  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;

  averageRating: number;
  totalReviews: number;

  isAcceptingPatients: boolean;
}

export type DoctorDocument = HydratedDocument<IDoctor>;

// Qualification Schema
const qualificationSchema = new Schema<IQualification>(
  {
    degree: {
      type: String,
      required: true,
      trim: true,
    },

    institution: {
      type: String,
      required: true,
      trim: true,
    },

    passingYear: {
      type: Number,
      min: 1950,
      max: 2100,
    },
  },
  {
    _id: false,
  }
);

// Verification Document Schema
const verificationDocumentSchema = new Schema<IVerificationDocument>(
  {
    documentType: {
      type: String,
      required: true,
      trim: true,
    },

    documentUrl: {
      type: String,
      required: true,
      trim: true,
    },

    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  }
);

// Doctor Schema
const doctorSchema = new Schema<IDoctor>(
  {
    // Reference to Mongoose User Profile
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // References to Department and Clinic models
    departmentIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "Department",
      },
    ],

    clinicIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "Clinic",
      },
    ],

    professionalTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    qualifications: {
      type: [qualificationSchema],
      required: true,
      validate: {
        validator: (value: IQualification[]) => value.length > 0,
        message: "At least one qualification is required",
      },
    },

    licenseNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    licenseCountry: {
      type: String,
      required: true,
      trim: true,
      default: "Bangladesh",
    },

    experienceYears: {
      type: Number,
      required: true,
      min: 0,
      max: 80,
    },

    consultationFees: {
      online: {
        type: Number,
        required: true,
        min: 0,
      },

      inPerson: {
        type: Number,
        required: true,
        min: 0,
      },
    },

    consultationModes: {
      type: [
        {
          type: String,
          enum: Object.values(CONSULTATION_MODE),
        },
      ],
      required: true,
      validate: {
        validator: (value: string[]) => value.length > 0,
        message: "At least one consultation mode is required",
      },
    },

    languages: {
      type: [String],
      default: ["English"],
      validate: {
        validator: (value: string[]) => value.length > 0,
        message: "At least one language is required",
      },
    },

    verificationDocuments: {
      type: [verificationDocumentSchema],
      default: [],
    },

    // Only the admin verification process should approve a doctor
    verificationStatus: {
      type: String,
      enum: Object.values(DOCTOR_VERIFICATION_STATUS),
      default: DOCTOR_VERIFICATION_STATUS.PENDING,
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

    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },

    isAcceptingPatients: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "doctors",
  }
);

// Query indexes
doctorSchema.index({
  verificationStatus: 1,
  departmentIds: 1,
});

doctorSchema.index({
  averageRating: -1,
});

doctorSchema.index({
  isAcceptingPatients: 1,
  verificationStatus: 1,
});

// Prevent model recompilation
const Doctor = models.Doctor || model<IDoctor>("Doctor", doctorSchema);

export default Doctor;
