import mongoose, { Schema, Types, type HydratedDocument } from "mongoose";

import {
  DOCTOR_VERIFICATION_STATUS,
  CONSULTATION_MODE,
} from "../config/constants.js";

export interface IQualification {
  degree: string;
  institution: string;
  passingYear?: number;
}

export interface IVerificationDocument {
  documentType: string;
  documentUrl: string;
  uploadedAt: Date;
}

export interface IConsultationFees {
  online: number;
  inPerson: number;
}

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

  // General doctor approval
  verificationStatus: "pending" | "approved" | "rejected";

  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;

  // Specialist verification
  isSpecialistVerified: boolean;
  specialistVerifiedBy?: Types.ObjectId | undefined;
  specialistVerifiedAt?: Date | undefined;

  averageRating: number;
  totalReviews: number;
  isAcceptingPatients: boolean;

  createdAt: Date;
  updatedAt: Date;
}

export type DoctorDocument = HydratedDocument<IDoctor>;

const qualificationSchema = new Schema<IQualification>(
  {
    degree: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    institution: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    passingYear: {
      type: Number,
      min: 1950,
      max: 2100,
      validate: {
        validator: (value: number) => Number.isInteger(value),
        message: "Passing year must be an integer.",
      },
    },
  },
  { _id: false }
);

const verificationDocumentSchema = new Schema<IVerificationDocument>(
  {
    documentType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    documentUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },

    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const doctorSchema = new Schema<IDoctor>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    departmentIds: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "Department",
        },
      ],
      default: [],
    },

    clinicIds: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "Clinic",
        },
      ],
      default: [],
    },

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
        message: "At least one qualification is required.",
      },
    },

    licenseNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 100,
    },

    licenseCountry: {
      type: String,
      required: true,
      trim: true,
      default: "Bangladesh",
      maxlength: 100,
    },

    experienceYears: {
      type: Number,
      required: true,
      min: 0,
      max: 80,
      validate: {
        validator: (value: number) => Number.isInteger(value),
        message: "Experience years must be an integer.",
      },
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
        message: "At least one consultation mode is required.",
      },
    },

    languages: {
      type: [String],
      default: ["English"],
      validate: {
        validator: (value: string[]) =>
          value.length > 0 &&
          value.every((language) => language.trim().length > 0),
        message: "At least one valid language is required.",
      },
    },

    verificationDocuments: {
      type: [verificationDocumentSchema],
      default: [],
    },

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

    // Specialist verification
    isSpecialistVerified: {
      type: Boolean,
      default: false,
    },

    specialistVerifiedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: undefined,
    },

    specialistVerifiedAt: {
      type: Date,
      default: undefined,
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
      validate: {
        validator: (value: number) => Number.isInteger(value),
        message: "Total reviews must be an integer.",
      },
    },

    isAcceptingPatients: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "doctors",
  }
);

// Indexes
doctorSchema.index(
  { userId: 1 },
  {
    unique: true,
    name: "unique_doctor_user",
  }
);

doctorSchema.index(
  { licenseCountry: 1, licenseNumber: 1 },
  {
    unique: true,
    name: "unique_medical_license",
  }
);

doctorSchema.index({
  verificationStatus: 1,
  departmentIds: 1,
});

doctorSchema.index({
  verificationStatus: 1,
  isAcceptingPatients: 1,
  averageRating: -1,
});

doctorSchema.index({
  "consultationFees.online": 1,
  verificationStatus: 1,
});

doctorSchema.index({
  "consultationFees.inPerson": 1,
  verificationStatus: 1,
});

// Prevent model recompilation during development
const ExistingDoctorModel = mongoose.models.Doctor as
  | mongoose.Model<IDoctor>
  | undefined;

const Doctor: mongoose.Model<IDoctor> =
  ExistingDoctorModel ?? mongoose.model<IDoctor>("Doctor", doctorSchema);

export default Doctor;
