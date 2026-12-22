import type { RequestHandler, Response } from "express";
import mongoose, { Types } from "mongoose";

import User from "../../models/user.model.js";
import Doctor from "../../models/doctor.model.js";
import Clinic from "../../models/clinic.model.js";
import Department from "../../models/department.model.js";
import DoctorApplication, {
  type ApplicationRole,
  type ApplicationStatus,
} from "../../models/doctor-application.model.js";

import {
  createDoctorApplicationSchema,
  doctorApplicationIdSchema,
  reviewDoctorApplicationSchema,
} from "../../validators/doctor-application.validator.js";

import {
  USER_ROLES,
  ACCOUNT_STATUS,
  DOCTOR_VERIFICATION_STATUS,
} from "../../config/constants.js";

// ============================================
// TYPES
// ============================================

interface AuthUser {
  id: string;
  email: string;
  role: string;
}

interface ApplicationFilter {
  status?: ApplicationStatus;
  requestedRole?: ApplicationRole;
}

// ============================================
// HELPERS
// ============================================

const getAuthUser = (res: Response): AuthUser | null => {
  return (res.locals.authUser as AuthUser | undefined) ?? null;
};

const sendError = (res: Response, status: number, message: string): void => {
  res.status(status).json({
    success: false,
    message,
  });
};

const getUserProfile = async (authUserId: string) => {
  return User.findOne({ authUserId }).exec();
};

const parsePagination = (value: unknown, fallback: number): number => {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }

  return parsed;
};

const isApplicationStatus = (value: string): value is ApplicationStatus => {
  return (
    value === DOCTOR_VERIFICATION_STATUS.PENDING ||
    value === DOCTOR_VERIFICATION_STATUS.APPROVED ||
    value === DOCTOR_VERIFICATION_STATUS.REJECTED
  );
};

const isApplicationRole = (value: string): value is ApplicationRole => {
  return value === USER_ROLES.DOCTOR || value === USER_ROLES.OPERATOR;
};

const isDuplicateKeyError = (error: unknown): boolean => {
  return (
    error instanceof mongoose.mongo.MongoServerError && error.code === 11000
  );
};

// ============================================
// CREATE APPLICATION
// POST /api/v1/doctor-applications
// ============================================

export const createDoctorApplication: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const authUser = getAuthUser(res);

    if (!authUser) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const validation = createDoctorApplicationSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Application validation failed.",
        errors: validation.error.flatten(),
      });
      return;
    }

    const user = await getUserProfile(authUser.id);

    if (!user) {
      sendError(res, 404, "User profile not found.");
      return;
    }

    if (user.status !== ACCOUNT_STATUS.ACTIVE) {
      sendError(res, 403, "Your account is not active.");
      return;
    }

    if (user.role !== USER_ROLES.PATIENT) {
      sendError(res, 403, "Only patient accounts can submit an application.");
      return;
    }

    const existingApplication = await DoctorApplication.findOne({
      userId: user._id,
      status: DOCTOR_VERIFICATION_STATUS.PENDING,
    }).exec();

    if (existingApplication) {
      sendError(res, 409, "You already have a pending application.");
      return;
    }

    const input = validation.data;

    // ========================================
    // DOCTOR APPLICATION
    // ========================================

    if (input.requestedRole === USER_ROLES.DOCTOR) {
      const departmentIds = input.departmentIds.map(
        (id) => new Types.ObjectId(id)
      );

      const departmentCount = await Department.countDocuments({
        _id: { $in: departmentIds },
        isActive: true,
      }).exec();

      if (departmentCount !== departmentIds.length) {
        sendError(
          res,
          400,
          "One or more selected departments do not exist or are inactive."
        );
        return;
      }

      const existingDoctor = await Doctor.findOne({
        userId: user._id,
      }).exec();

      if (existingDoctor) {
        sendError(
          res,
          409,
          "A doctor profile already exists for this account."
        );
        return;
      }

      const duplicateLicense = await DoctorApplication.findOne({
        licenseCountry: input.licenseCountry,
        licenseNumber: input.licenseNumber,
        status: DOCTOR_VERIFICATION_STATUS.PENDING,
      }).exec();

      if (duplicateLicense) {
        sendError(
          res,
          409,
          "This medical license is already used in a pending application."
        );
        return;
      }

      const application = await DoctorApplication.create({
        userId: user._id,
        requestedRole: input.requestedRole,
        professionalTitle: input.professionalTitle,

        qualifications: input.qualifications.map((item) => ({
          degree: item.degree,
          institution: item.institution,
          ...(item.passingYear !== undefined
            ? { passingYear: item.passingYear }
            : {}),
        })),

        licenseNumber: input.licenseNumber,
        licenseCountry: input.licenseCountry,
        experienceYears: input.experienceYears,
        consultationFees: input.consultationFees,
        consultationModes: input.consultationModes,
        departmentIds,

        verificationDocuments: input.verificationDocuments.map((item) => ({
          documentType: item.documentType,
          documentUrl: item.documentUrl,
        })),

        ...(input.applicantMessage
          ? { applicantMessage: input.applicantMessage }
          : {}),
      });

      res.status(201).json({
        success: true,
        message: "Doctor application submitted successfully.",
        data: application,
      });

      return;
    }

    // ========================================
    // OPERATOR APPLICATION
    // ========================================

    let clinicObjectId: Types.ObjectId | undefined;

    if (input.clinicId) {
      clinicObjectId = new Types.ObjectId(input.clinicId);

      const clinic = await Clinic.findById(clinicObjectId).exec();

      if (!clinic || !clinic.isActive) {
        sendError(res, 404, "Selected clinic was not found or is inactive.");
        return;
      }

      if (clinic.verificationStatus !== "approved") {
        sendError(res, 400, "Selected clinic has not been approved yet.");
        return;
      }
    }

    const application = await DoctorApplication.create({
      userId: user._id,
      requestedRole: input.requestedRole,

      ...(clinicObjectId ? { clinicId: clinicObjectId } : {}),
      ...(input.clinicName ? { clinicName: input.clinicName } : {}),
      ...(input.clinicAddress ? { clinicAddress: input.clinicAddress } : {}),
      ...(input.clinicPhone ? { clinicPhone: input.clinicPhone } : {}),
      ...(input.clinicRegistrationNumber
        ? {
            clinicRegistrationNumber: input.clinicRegistrationNumber,
          }
        : {}),

      verificationDocuments: input.verificationDocuments.map((item) => ({
        documentType: item.documentType,
        documentUrl: item.documentUrl,
      })),

      ...(input.applicantMessage
        ? { applicantMessage: input.applicantMessage }
        : {}),
    });

    res.status(201).json({
      success: true,
      message: "Operator application submitted successfully.",
      data: application,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      sendError(
        res,
        409,
        "A pending application already exists or the submitted details are duplicated."
      );
      return;
    }

    next(error);
  }
};

// ============================================
// GET MY APPLICATIONS
// GET /api/v1/doctor-applications/my
// ============================================

export const getMyApplications: RequestHandler = async (_req, res, next) => {
  try {
    const authUser = getAuthUser(res);

    if (!authUser) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const user = await getUserProfile(authUser.id);

    if (!user) {
      sendError(res, 404, "User profile not found.");
      return;
    }

    if (user.status !== ACCOUNT_STATUS.ACTIVE) {
      sendError(res, 403, "Your account is not active.");
      return;
    }

    const applications = await DoctorApplication.find({
      userId: user._id,
    })
      .sort({ createdAt: -1 })
      .exec();

    res.status(200).json({
      success: true,
      message: "Your applications retrieved successfully.",
      data: applications,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// GET ALL APPLICATIONS (ADMIN)
// GET /api/v1/doctor-applications
// ============================================

export const getAllApplications: RequestHandler = async (req, res, next) => {
  try {
    const authUser = getAuthUser(res);

    if (!authUser) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const admin = await getUserProfile(authUser.id);

    if (!admin || admin.role !== USER_ROLES.ADMIN) {
      sendError(res, 403, "Only administrators can view all applications.");
      return;
    }

    if (admin.status !== ACCOUNT_STATUS.ACTIVE) {
      sendError(res, 403, "Your admin account is not active.");
      return;
    }

    const page = parsePagination(req.query.page, 1);
    const limit = Math.min(parsePagination(req.query.limit, 10), 100);

    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;

    const requestedRole =
      typeof req.query.requestedRole === "string"
        ? req.query.requestedRole
        : undefined;

    // Validate status
    if (status !== undefined && !isApplicationStatus(status)) {
      sendError(res, 400, "Invalid application status filter.");
      return;
    }

    // Validate requested role
    if (requestedRole !== undefined && !isApplicationRole(requestedRole)) {
      sendError(res, 400, "Invalid requested role filter.");
      return;
    }

    // Build filter without assigning undefined.
    const filter: ApplicationFilter = {
      ...(status !== undefined ? { status } : {}),
      ...(requestedRole !== undefined ? { requestedRole } : {}),
    };

    const skip = (page - 1) * limit;

    const [applications, total] = await Promise.all([
      DoctorApplication.find(filter)
        .populate("userId", "authUserId role status")
        .populate("departmentIds", "name slug")
        .populate("clinicId", "name slug")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),

      DoctorApplication.countDocuments(filter).exec(),
    ]);

    res.status(200).json({
      success: true,
      message: "Applications retrieved successfully.",
      data: applications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// GET SINGLE APPLICATION
// GET /api/v1/doctor-applications/:applicationId
// ============================================

export const getSingleApplication: RequestHandler = async (req, res, next) => {
  try {
    const authUser = getAuthUser(res);

    if (!authUser) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const validation = doctorApplicationIdSchema.safeParse({
      applicationId: req.params.applicationId,
    });

    if (!validation.success) {
      sendError(res, 400, "Invalid application ID.");
      return;
    }

    const user = await getUserProfile(authUser.id);

    if (!user) {
      sendError(res, 404, "User profile not found.");
      return;
    }

    if (user.status !== ACCOUNT_STATUS.ACTIVE) {
      sendError(res, 403, "Your account is not active.");
      return;
    }

    const applicationId = new Types.ObjectId(validation.data.applicationId);

    // Query chaining avoids the problematic findOne overload.
    const application = await DoctorApplication.findOne()
      .where("_id")
      .equals(applicationId)
      .exec();

    if (!application) {
      sendError(res, 404, "Application not found.");
      return;
    }

    const isOwner = application.userId.equals(user._id);
    const isAdmin = user.role === USER_ROLES.ADMIN;

    if (!isOwner && !isAdmin) {
      sendError(
        res,
        403,
        "You do not have permission to view this application."
      );
      return;
    }

    await application.populate([
      {
        path: "userId",
        select: "authUserId role status",
      },
      {
        path: "departmentIds",
        select: "name slug",
      },
      {
        path: "clinicId",
        select: "name slug",
      },
    ]);

    res.status(200).json({
      success: true,
      message: "Application retrieved successfully.",
      data: application,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// REVIEW APPLICATION (ADMIN)
// PATCH /api/v1/doctor-applications/:applicationId/review
// ============================================

export const reviewDoctorApplication: RequestHandler = async (
  req,
  res,
  next
) => {
  let session: mongoose.ClientSession | null = null;

  try {
    const authUser = getAuthUser(res);

    if (!authUser) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const idValidation = doctorApplicationIdSchema.safeParse({
      applicationId: req.params.applicationId,
    });

    if (!idValidation.success) {
      sendError(res, 400, "Invalid application ID.");
      return;
    }

    const bodyValidation = reviewDoctorApplicationSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: "Review validation failed.",
        errors: bodyValidation.error.flatten(),
      });
      return;
    }

    const admin = await getUserProfile(authUser.id);

    if (!admin || admin.role !== USER_ROLES.ADMIN) {
      sendError(res, 403, "Only administrators can review applications.");
      return;
    }

    if (admin.status !== ACCOUNT_STATUS.ACTIVE) {
      sendError(res, 403, "Your admin account is not active.");
      return;
    }

    const applicationObjectId = new Types.ObjectId(
      idValidation.data.applicationId
    );

    const { action, rejectionReason } = bodyValidation.data;

    session = await mongoose.startSession();

    const activeSession = session;

    let reviewedApplication: unknown = null;

    await activeSession.withTransaction(async () => {
      // Find pending application using query chaining.
      const application = await DoctorApplication.findOne()
        .where("_id")
        .equals(applicationObjectId)
        .where("status")
        .equals(DOCTOR_VERIFICATION_STATUS.PENDING)
        .session(activeSession)
        .exec();

      if (!application) {
        const existingApplication = await DoctorApplication.findOne()
          .where("_id")
          .equals(applicationObjectId)
          .session(activeSession)
          .exec();

        if (!existingApplication) {
          throw new Error("APPLICATION_NOT_FOUND");
        }

        throw new Error("APPLICATION_ALREADY_REVIEWED");
      }

      const applicant = await User.findOne()
        .where("_id")
        .equals(application.userId)
        .session(activeSession)
        .exec();

      if (!applicant) {
        throw new Error("APPLICANT_NOT_FOUND");
      }

      if (applicant.status !== ACCOUNT_STATUS.ACTIVE) {
        throw new Error("APPLICANT_ACCOUNT_INACTIVE");
      }

      const reviewedAt = new Date();

      // --------------------------------------
      // REJECT APPLICATION
      // --------------------------------------

      if (action === "reject") {
        application.status = DOCTOR_VERIFICATION_STATUS.REJECTED;

        application.reviewedBy = admin._id;
        application.reviewedAt = reviewedAt;

        if (rejectionReason) {
          application.rejectionReason = rejectionReason;
        }

        await application.save({
          session: activeSession,
        });

        reviewedApplication = application.toObject();

        return;
      }

      // --------------------------------------
      // APPROVE DOCTOR APPLICATION
      // --------------------------------------

      if (application.requestedRole === USER_ROLES.DOCTOR) {
        if (
          !application.professionalTitle ||
          !application.licenseNumber ||
          application.experienceYears === undefined ||
          !application.consultationFees ||
          !application.consultationModes?.length ||
          !application.qualifications?.length ||
          !application.departmentIds?.length
        ) {
          throw new Error("DOCTOR_APPLICATION_INCOMPLETE");
        }

        const existingDoctor = await Doctor.findOne({
          userId: applicant._id,
        })
          .session(activeSession)
          .exec();

        if (existingDoctor) {
          throw new Error("DOCTOR_PROFILE_ALREADY_EXISTS");
        }

        const duplicateLicense = await Doctor.findOne({
          licenseCountry: application.licenseCountry ?? "Bangladesh",
          licenseNumber: application.licenseNumber,
        })
          .session(activeSession)
          .exec();

        if (duplicateLicense) {
          throw new Error("DUPLICATE_MEDICAL_LICENSE");
        }

        const qualifications = application.qualifications.map((item) => ({
          degree: item.degree,
          institution: item.institution,
          ...(item.passingYear !== undefined
            ? { passingYear: item.passingYear }
            : {}),
        }));

        await Doctor.create(
          [
            {
              userId: applicant._id,
              departmentIds: application.departmentIds,
              clinicIds: [],
              professionalTitle: application.professionalTitle,
              qualifications,
              licenseNumber: application.licenseNumber,
              licenseCountry: application.licenseCountry ?? "Bangladesh",
              experienceYears: application.experienceYears,
              consultationFees: application.consultationFees,
              consultationModes: application.consultationModes,
              verificationDocuments: application.verificationDocuments,
              verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
              reviewedBy: admin._id,
              reviewedAt,
              isAcceptingPatients: false,
            },
          ],
          {
            session: activeSession,
          }
        );
      }

      // --------------------------------------
      // APPROVE OPERATOR APPLICATION
      // --------------------------------------

      if (application.requestedRole === USER_ROLES.OPERATOR) {
        if (application.clinicId) {
          // Query chaining avoids the findOne overload issue.
          const clinic = await Clinic.findOne()
            .where("_id")
            .equals(application.clinicId)
            .session(activeSession)
            .exec();

          if (
            !clinic ||
            !clinic.isActive ||
            clinic.verificationStatus !== "approved"
          ) {
            throw new Error("CLINIC_NOT_AVAILABLE");
          }
        }

        // New clinic registration is handled by a
        // separate structured clinic-registration workflow.
      }

      // --------------------------------------
      // UPDATE USER ROLE
      // --------------------------------------

      applicant.role = application.requestedRole;

      await applicant.save({
        session: activeSession,
      });

      // --------------------------------------
      // UPDATE APPLICATION
      // --------------------------------------

      application.status = DOCTOR_VERIFICATION_STATUS.APPROVED;

      application.reviewedBy = admin._id;
      application.reviewedAt = reviewedAt;

      application.set("rejectionReason", undefined);

      await application.save({
        session: activeSession,
      });

      reviewedApplication = application.toObject();
    });

    res.status(200).json({
      success: true,
      message:
        action === "approve"
          ? "Application approved successfully."
          : "Application rejected successfully.",
      data: reviewedApplication,
    });
  } catch (error) {
    const errorCode = error instanceof Error ? error.message : "";

    const knownErrors: Record<string, { status: number; message: string }> = {
      APPLICATION_NOT_FOUND: {
        status: 404,
        message: "Application not found.",
      },

      APPLICATION_ALREADY_REVIEWED: {
        status: 409,
        message: "This application has already been reviewed.",
      },

      APPLICANT_NOT_FOUND: {
        status: 404,
        message: "Applicant profile not found.",
      },

      APPLICANT_ACCOUNT_INACTIVE: {
        status: 403,
        message: "Applicant account is not active.",
      },

      DOCTOR_APPLICATION_INCOMPLETE: {
        status: 400,
        message: "Doctor application is missing required information.",
      },

      DOCTOR_PROFILE_ALREADY_EXISTS: {
        status: 409,
        message: "A doctor profile already exists for this applicant.",
      },

      DUPLICATE_MEDICAL_LICENSE: {
        status: 409,
        message: "This medical license is already registered.",
      },

      CLINIC_NOT_AVAILABLE: {
        status: 400,
        message: "The selected clinic is not available for this application.",
      },
    };

    const knownError = knownErrors[errorCode];

    if (knownError) {
      sendError(res, knownError.status, knownError.message);
      return;
    }

    if (isDuplicateKeyError(error)) {
      sendError(
        res,
        409,
        "A doctor profile or medical license with these details already exists."
      );
      return;
    }

    next(error);
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};
