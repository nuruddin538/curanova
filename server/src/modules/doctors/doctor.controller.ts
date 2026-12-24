import type { RequestHandler } from "express";
import mongoose, { Types } from "mongoose";

import Doctor from "../../models/doctor.model.js";
import { DOCTOR_VERIFICATION_STATUS } from "../../config/constants.js";

interface DoctorProfile {
  _id: Types.ObjectId;
  authUserId: string;
  avatarUrl?: string;
}

interface DepartmentInfo {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
}

interface AuthUser {
  _id: string;
  name?: string;
  image?: string | null;
}

const parsePositiveInteger = (
  value: unknown,
  fallback: number
): number | null => {
  if (value === undefined) return fallback;
  if (typeof value !== "string" && typeof value !== "number") return null;

  const parsed = Number(value);

  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

// ============================================
// GET FEATURED DOCTORS
// GET /api/v1/doctors/featured
// ============================================

export const getFeaturedDoctors: RequestHandler = async (req, res, next) => {
  try {
    const page = parsePositiveInteger(req.query.page, 1);
    const limit = parsePositiveInteger(req.query.limit, 6);

    if (page === null || limit === null || limit > 50) {
      res.status(400).json({
        success: false,
        message: "Page must be positive and limit must be between 1 and 50.",
      });
      return;
    }

    const filter = {
      verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
      isAcceptingPatients: true,
    };

    const [records, total] = await Promise.all([
      Doctor.find(filter)
        .select(
          "userId departmentIds professionalTitle qualifications experienceYears consultationFees consultationModes languages averageRating totalReviews"
        )
        .populate({
          path: "userId",
          select: "authUserId avatarUrl",
        })
        .populate({
          path: "departmentIds",
          select: "name slug icon image",
          match: { isActive: true },
        })
        .sort({ averageRating: -1, totalReviews: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      Doctor.countDocuments(filter).exec(),
    ]);

    const doctors = records as unknown as Array<{
      _id: Types.ObjectId;
      userId: DoctorProfile | null;
      departmentIds: DepartmentInfo[];
      professionalTitle: string;
      qualifications: Array<{
        degree: string;
        institution: string;
        passingYear?: number;
      }>;
      experienceYears: number;
      consultationFees: { online: number; inPerson: number };
      consultationModes: string[];
      languages: string[];
      averageRating: number;
      totalReviews: number;
    }>;

    const database = mongoose.connection.db;

    if (!database) {
      throw new Error("MongoDB connection is not available.");
    }

    const authUserIds = doctors
      .map((doctor) => doctor.userId?.authUserId)
      .filter((id): id is string => Boolean(id));

    const authUsers =
      authUserIds.length > 0
        ? await database
            .collection<AuthUser>("user")
            .find(
              { _id: { $in: authUserIds } },
              { projection: { _id: 1, name: 1, image: 1 } }
            )
            .toArray()
        : [];

    const authUserMap = new Map(
      authUsers.map((user) => [String(user._id), user])
    );

    const data = doctors.map((doctor) => {
      const profile = doctor.userId;
      const authUser = profile
        ? authUserMap.get(profile.authUserId)
        : undefined;

      return {
        id: doctor._id.toString(),
        name: authUser?.name ?? "Verified Medical Specialist",
        image: authUser?.image || profile?.avatarUrl || null,
        professionalTitle: doctor.professionalTitle,
        qualifications: doctor.qualifications ?? [],
        experienceYears: doctor.experienceYears,
        consultationFees: doctor.consultationFees,
        consultationModes: doctor.consultationModes ?? [],
        languages: doctor.languages ?? [],
        averageRating: doctor.averageRating ?? 0,
        totalReviews: doctor.totalReviews ?? 0,
        departments: (doctor.departmentIds ?? []).map((department) => ({
          id: department._id.toString(),
          name: department.name,
          slug: department.slug,
          icon: department.icon ?? null,
          image: department.image ?? null,
        })),
      };
    });

    res.status(200).json({
      success: true,
      message: "Featured doctors retrieved successfully.",
      data,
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
// GET HOME TRUST METRICS
// GET /api/v1/doctors/home-metrics
// ============================================

export const getHomeMetrics: RequestHandler = async (_req, res, next) => {
  try {
    const database = mongoose.connection.db;

    if (!database) {
      throw new Error("MongoDB connection is not available.");
    }

    const [doctorStats] = await Doctor.aggregate<{
      verifiedDoctors: number;
      totalReviews: number;
      weightedRating: number;
    }>([
      {
        $match: {
          verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
        },
      },
      {
        $group: {
          _id: null,
          verifiedDoctors: { $sum: 1 },
          totalReviews: { $sum: "$totalReviews" },
          weightedRating: {
            $sum: {
              $multiply: ["$averageRating", "$totalReviews"],
            },
          },
        },
      },
    ]);

    const appointmentCount = await database
      .collection("appointments")
      .countDocuments({});

    const totalReviews = doctorStats?.totalReviews ?? 0;

    const weightedRating = doctorStats?.weightedRating ?? 0;

    const averageRating =
      totalReviews > 0 ? Number((weightedRating / totalReviews).toFixed(1)) : 0;

    res.status(200).json({
      success: true,
      message: "Home metrics retrieved successfully.",
      data: {
        verifiedDoctors: doctorStats?.verifiedDoctors ?? 0,
        patientReviews: totalReviews,
        averageRating,
        appointmentsRecorded: appointmentCount,
      },
    });
  } catch (error) {
    next(error);
  }
};
