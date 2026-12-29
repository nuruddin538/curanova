import mongoose, { Types } from "mongoose";
import type { RequestHandler, Response } from "express";

import User from "../../models/user.model.js";
import Doctor from "../../models/doctor.model.js";
import Clinic from "../../models/clinic.model.js";
import Department from "../../models/department.model.js";
import DoctorApplication, {
  type ApplicationRole,
  type ApplicationStatus,
} from "../../models/doctor-application.model.js";

import type { AuthenticatedUser } from "../../middlewares/auth.middleware.js";

import {
  USER_ROLES,
  ACCOUNT_STATUS,
  DOCTOR_VERIFICATION_STATUS,
} from "../../config/constants.js";

import {
  createDoctorApplicationSchema,
  doctorApplicationIdSchema,
  reviewDoctorApplicationSchema,
} from "../../validators/doctor-application.validator.js";

// ============================================
// TYPES
// ============================================

interface ApplicationFilter {
  status?: ApplicationStatus;
  requestedRole?: ApplicationRole;
}

interface DoctorQualificationInput {
  degree: string;
  institution: string;
  passingYear?: number;
}

// ============================================
// HELPERS
// ============================================

const getAuthUser = (res: Response): AuthenticatedUser | null => {
  return (res.locals.authUser as AuthenticatedUser | undefined) ?? null;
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

const isActiveUser = (user: { status: string }): boolean => {
  return user.status === ACCOUNT_STATUS.ACTIVE;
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

    if (!isActiveUser(user)) {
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

      const normalizedLicenseNumber = input.licenseNumber.trim().toUpperCase();

      const normalizedLicenseCountry = input.licenseCountry.trim();

      const duplicateLicense = await DoctorApplication.findOne({
        licenseCountry: normalizedLicenseCountry,
        licenseNumber: normalizedLicenseNumber,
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

      const qualifications = input.qualifications.map((item) => ({
        degree: item.degree,
        institution: item.institution,
        ...(item.passingYear !== undefined
          ? { passingYear: item.passingYear }
          : {}),
      }));

      const application = await DoctorApplication.create({
        userId: user._id,
        requestedRole: input.requestedRole,
        professionalTitle: input.professionalTitle,
        ...(input.profileImageUrl
          ? { profileImageUrl: input.profileImageUrl }
          : {}),
        qualifications,
        licenseNumber: normalizedLicenseNumber,
        licenseCountry: normalizedLicenseCountry,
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

    if (!isActiveUser(user)) {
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
// GET ALL APPLICATIONS
// ADMIN ONLY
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

    if (!isActiveUser(admin)) {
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

    if (status !== undefined && !isApplicationStatus(status)) {
      sendError(res, 400, "Invalid application status filter.");
      return;
    }

    if (requestedRole !== undefined && !isApplicationRole(requestedRole)) {
      sendError(res, 400, "Invalid requested role filter.");
      return;
    }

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
// OWNER OR ADMIN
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

    if (!isActiveUser(user)) {
      sendError(res, 403, "Your account is not active.");
      return;
    }

    const applicationObjectId = new Types.ObjectId(
      validation.data.applicationId
    );

    const application = await DoctorApplication.findById(
      applicationObjectId
    ).exec();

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
// REVIEW APPLICATION
// ADMIN ONLY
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

    if (!isActiveUser(admin)) {
      sendError(res, 403, "Your admin account is not active.");
      return;
    }

    const applicationObjectId = new Types.ObjectId(
      idValidation.data.applicationId
    );

    const { action, rejectionReason } = bodyValidation.data;

    session = await mongoose.startSession();

    let reviewedApplication: unknown = null;

    await session.withTransaction(async () => {
      const application = await DoctorApplication.findById(applicationObjectId)
        .session(session)
        .exec();

      if (!application) {
        throw new Error("APPLICATION_NOT_FOUND");
      }

      if (application.status !== DOCTOR_VERIFICATION_STATUS.PENDING) {
        throw new Error("APPLICATION_ALREADY_REVIEWED");
      }

      const applicant = await User.findById(application.userId)
        .session(session)
        .exec();

      if (!applicant) {
        throw new Error("APPLICANT_NOT_FOUND");
      }

      if (!isActiveUser(applicant)) {
        throw new Error("APPLICANT_ACCOUNT_INACTIVE");
      }

      if (applicant.role !== USER_ROLES.PATIENT) {
        throw new Error("APPLICANT_ROLE_CHANGED");
      }

      const reviewedAt = new Date();

      // --------------------------------------
      // REJECT APPLICATION
      // --------------------------------------

      if (action === "reject") {
        application.status = DOCTOR_VERIFICATION_STATUS.REJECTED;

        application.reviewedBy = admin._id;
        application.reviewedAt = reviewedAt;

        application.set("rejectionReason", rejectionReason);

        await application.save({ session });

        reviewedApplication = application.toObject();

        return;
      }

      // --------------------------------------
      // APPROVE DOCTOR APPLICATION
      // --------------------------------------

      if (application.requestedRole === USER_ROLES.DOCTOR) {
        const professionalTitle = application.professionalTitle;
        const licenseNumber = application.licenseNumber;
        const licenseCountry = application.licenseCountry || "Bangladesh";
        const experienceYears = application.experienceYears;
        const consultationFees = application.consultationFees;
        const consultationModes = application.consultationModes;
        const departmentIds = application.departmentIds;
        const qualifications = application.qualifications;

        if (
          !professionalTitle ||
          !licenseNumber ||
          experienceYears === undefined ||
          !consultationFees ||
          !consultationModes ||
          consultationModes.length === 0 ||
          !qualifications ||
          qualifications.length === 0 ||
          !departmentIds ||
          departmentIds.length === 0
        ) {
          throw new Error("DOCTOR_APPLICATION_INCOMPLETE");
        }

        const existingDoctor = await Doctor.findOne({
          userId: applicant._id,
        })
          .session(session)
          .exec();

        if (existingDoctor) {
          throw new Error("DOCTOR_PROFILE_ALREADY_EXISTS");
        }

        const normalizedLicenseNumber = licenseNumber.trim().toUpperCase();

        const duplicateLicense = await Doctor.findOne({
          licenseCountry,
          licenseNumber: normalizedLicenseNumber,
        })
          .session(session)
          .exec();

        if (duplicateLicense) {
          throw new Error("DUPLICATE_MEDICAL_LICENSE");
        }

        const doctorQualifications: DoctorQualificationInput[] =
          qualifications.map((item) => ({
            degree: item.degree,
            institution: item.institution,
            ...(item.passingYear !== undefined
              ? { passingYear: item.passingYear }
              : {}),
          }));

        if (application.profileImageUrl) {
          applicant.avatarUrl = application.profileImageUrl;
          await applicant.save({ session });
        }

        await Doctor.create(
          [
            {
              userId: applicant._id,
              departmentIds,
              clinicIds: [],
              professionalTitle,
              qualifications: doctorQualifications,
              licenseNumber: normalizedLicenseNumber,
              licenseCountry,
              experienceYears,

              consultationFees: {
                online: consultationFees.online,
                inPerson: consultationFees.inPerson,
              },

              consultationModes,
              verificationDocuments: application.verificationDocuments,

              verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,

              reviewedBy: admin._id,
              reviewedAt,
              isAcceptingPatients: false,
            },
          ],
          { session }
        );
      }

      // --------------------------------------
      // APPROVE OPERATOR APPLICATION
      // --------------------------------------

      if (application.requestedRole === USER_ROLES.OPERATOR) {
        let clinic = null;

        if (application.clinicId) {
          clinic = await Clinic.findOne({
            _id: application.clinicId,
            isActive: true,
            verificationStatus: "approved",
          })
            .session(session)
            .exec();

          if (!clinic) throw new Error("CLINIC_NOT_AVAILABLE");
        } else {
          const clinicName = application.clinicName?.trim();
          const rawAddress = application.clinicAddress?.trim();
          const phone =
            application.clinicPhone?.trim() || applicant.phoneNumber?.trim();

          if (!clinicName || !rawAddress || !phone) {
            throw new Error("NEW_CLINIC_DETAILS_INCOMPLETE");
          }

          // Existing application form submits a comma-separated address.
          // Preserve the full address and derive the final locality fields
          // only from explicitly supplied comma-separated segments.
          const addressParts = rawAddress
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean);
          const street = addressParts[0] || rawAddress;
          const locality =
            addressParts.length > 1
              ? addressParts[addressParts.length - 1]
              : "Not specified";
          const area =
            addressParts.length > 2
              ? addressParts[addressParts.length - 2]
              : undefined;
          const baseSlug =
            clinicName
              .toLowerCase()
              .normalize("NFKD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "")
              .slice(0, 130) || "clinic";
          let slug = baseSlug;
          let suffix = 2;
          while (await Clinic.exists({ slug }).session(session)) {
            slug = `${baseSlug}-${suffix++}`;
          }

          // Use a document instance instead of Model.create(array, options).
          // This avoids the Mongoose 9 overload mismatch while keeping the
          // clinic creation inside the active transaction.
          const createdClinic = new Clinic({
            name: clinicName,
            slug,
            description:
              "Clinic registered through CuraNova operator application.",
            address: {
              street,
              ...(area ? { area } : {}),
              city: locality,
              district: locality,
              country: "Bangladesh",
            },
            contact: { phone },
            facilities: [],
            openingHours: [],
            operatorIds: [applicant._id],
            verificationStatus: "approved",
            reviewedBy: admin._id,
            reviewedAt,
            isActive: true,
          });

          await createdClinic.save({ session });
          clinic = createdClinic;
        }

        // Attach the approved operator to the selected or newly created clinic.
        if (!clinic.operatorIds.some((id) => id.equals(applicant._id))) {
          clinic.operatorIds.push(applicant._id);
          await clinic.save({ session });
        }
      }

      // --------------------------------------
      // UPDATE USER PROFILE ROLE
      // --------------------------------------

      applicant.role = application.requestedRole;

      await applicant.save({ session });

      // --------------------------------------
      // UPDATE APPLICATION STATUS
      // --------------------------------------

      application.status = DOCTOR_VERIFICATION_STATUS.APPROVED;

      application.reviewedBy = admin._id;
      application.reviewedAt = reviewedAt;

      application.set("rejectionReason", undefined);

      await application.save({ session });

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

      APPLICANT_ROLE_CHANGED: {
        status: 409,
        message:
          "The applicant account role has changed and this application can no longer be approved.",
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
      NEW_CLINIC_DETAILS_INCOMPLETE: {
        status: 400,
        message:
          "A new clinic requires a name, address, and contact phone before approval.",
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
