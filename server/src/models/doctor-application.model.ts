import mongoose, { Schema, Types, type HydratedDocument } from "mongoose";

import {
  APPLICATION_ROLES,
  DOCTOR_VERIFICATION_STATUS,
  CONSULTATION_MODE,
} from "../config/constants.js";

export type ApplicationRole = (typeof APPLICATION_ROLES)[number];

export type ApplicationStatus =
  (typeof DOCTOR_VERIFICATION_STATUS)[keyof typeof DOCTOR_VERIFICATION_STATUS];

export interface IApplicationQualification {
  degree: string;
  institution: string;
  passingYear?: number;
}

export interface IApplicationDocument {
  documentType: string;
  documentUrl: string;
  uploadedAt: Date;
}

export interface IApplicationConsultationFees {
  online: number;
  inPerson: number;
}

export interface IDoctorApplication {
  userId: Types.ObjectId;
  requestedRole: ApplicationRole;

  professionalTitle?: string;
  profileImageUrl?: string;
  qualifications: IApplicationQualification[];

  licenseNumber?: string;
  licenseCountry?: string;
  experienceYears?: number;

  consultationFees?: IApplicationConsultationFees;
  consultationModes?: ("online" | "in-person")[];

  departmentIds: Types.ObjectId[];

  clinicId?: Types.ObjectId;
  clinicName?: string;
  clinicAddress?: string;
  clinicPhone?: string;
  clinicRegistrationNumber?: string;

  verificationDocuments: IApplicationDocument[];

  status: ApplicationStatus;
  applicantMessage?: string;

  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;

  createdAt: Date;
  updatedAt: Date;
}

export type DoctorApplicationDocument = HydratedDocument<IDoctorApplication>;

const qualificationSchema = new Schema<IApplicationQualification>(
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

const applicationDocumentSchema = new Schema<IApplicationDocument>(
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

const consultationFeesSchema = new Schema<IApplicationConsultationFees>(
  {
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
  { _id: false }
);

const doctorApplicationSchema = new Schema<IDoctorApplication>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    requestedRole: {
      type: String,
      enum: [...APPLICATION_ROLES],
      required: true,
    },

    professionalTitle: {
      type: String,
      trim: true,
      maxlength: 120,
    },

    profileImageUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
    },

    qualifications: {
      type: [qualificationSchema],
      default: [],
    },

    licenseNumber: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 100,
    },

    licenseCountry: {
      type: String,
      trim: true,
      default: "Bangladesh",
      maxlength: 100,
    },

    experienceYears: {
      type: Number,
      min: 0,
      max: 80,
    },

    consultationFees: {
      type: consultationFeesSchema,
    },

    consultationModes: {
      type: [
        {
          type: String,
          enum: Object.values(CONSULTATION_MODE),
        },
      ],
      default: [],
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

    clinicId: {
      type: Schema.Types.ObjectId,
      ref: "Clinic",
    },

    clinicName: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    clinicAddress: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    clinicPhone: {
      type: String,
      trim: true,
      maxlength: 20,
    },

    clinicRegistrationNumber: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 100,
    },

    verificationDocuments: {
      type: [applicationDocumentSchema],
      default: [],
      validate: {
        validator: (value: IApplicationDocument[]) => value.length > 0,
        message: "At least one verification document is required.",
      },
    },

    status: {
      type: String,
      enum: Object.values(DOCTOR_VERIFICATION_STATUS),
      default: DOCTOR_VERIFICATION_STATUS.PENDING,
      required: true,
    },

    applicantMessage: {
      type: String,
      trim: true,
      maxlength: 2000,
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
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "doctor_applications",
  }
);

// Only one pending application per user.
doctorApplicationSchema.index(
  { userId: 1 },
  {
    unique: true,
    name: "one_pending_application_per_user",
    partialFilterExpression: {
      status: DOCTOR_VERIFICATION_STATUS.PENDING,
    },
  }
);

doctorApplicationSchema.index({
  userId: 1,
  createdAt: -1,
});

doctorApplicationSchema.index({
  status: 1,
  createdAt: -1,
});

doctorApplicationSchema.index({
  requestedRole: 1,
  status: 1,
});

// Express backend: register the model once.
const DoctorApplication = mongoose.models.DoctorApplication as
  | mongoose.Model<IDoctorApplication>
  | undefined;

const DoctorApplicationModel: mongoose.Model<IDoctorApplication> =
  DoctorApplication ??
  mongoose.model<IDoctorApplication>(
    "DoctorApplication",
    doctorApplicationSchema
  );

export default DoctorApplicationModel;
