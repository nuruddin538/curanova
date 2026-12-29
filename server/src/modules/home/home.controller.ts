import type { RequestHandler } from "express";
import mongoose from "mongoose";

import Doctor from "../../models/doctor.model.js";
import Department from "../../models/department.model.js";

import { DOCTOR_VERIFICATION_STATUS } from "../../config/constants.js";

interface BetterAuthUser {
  _id: string;
  name?: string;
  email?: string;
  image?: string;
}

const getDatabase = () => {
  const database = mongoose.connection.db;

  if (!database) {
    throw new Error("Database connection is not established.");
  }

  return database;
};

// ============================================
// FEATURED DOCTORS
// GET /api/v1/home/featured-doctors
// ============================================

export const getFeaturedDoctors: RequestHandler = async (req, res, next) => {
  try {
    const requestedLimit = Number(req.query.limit);

    const limit =
      Number.isInteger(requestedLimit) && requestedLimit > 0
        ? Math.min(requestedLimit, 12)
        : 6;

    const doctors = await Doctor.find({
      verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
    })
      .populate({
        path: "userId",
        select: "authUserId avatarUrl bio",
      })
      .populate({
        path: "departmentIds",
        select: "name slug icon image",
      })
      .sort({
        averageRating: -1,
        totalReviews: -1,
        experienceYears: -1,
      })
      .limit(limit)
      .lean()
      .exec();

    const authUserIds = doctors
      .map((doctor) => {
        const profile = doctor.userId as unknown as {
          authUserId?: string;
        } | null;

        return profile?.authUserId;
      })
      .filter((id): id is string => Boolean(id));

    // Better Auth uses string IDs, not MongoDB ObjectIds.
    const authUserCollection = getDatabase().collection<BetterAuthUser>("user");

    const authUsers: BetterAuthUser[] = authUserIds.length
      ? await authUserCollection
          .find(
            {
              _id: { $in: authUserIds },
            },
            {
              projection: {
                _id: 1,
                name: 1,
                email: 1,
                image: 1,
              },
            }
          )
          .toArray()
      : [];

    const authUserMap = new Map(authUsers.map((user) => [user._id, user]));

    const data = doctors.map((doctor) => {
      const profile = doctor.userId as unknown as {
        authUserId?: string;
        avatarUrl?: string;
        bio?: string;
      } | null;

      const authUser = profile?.authUserId
        ? authUserMap.get(profile.authUserId)
        : undefined;

      return {
        id: String(doctor._id),

        name: authUser?.name || "Medical Specialist",

        avatarUrl:
          profile?.avatarUrl?.trim() || authUser?.image?.trim() || null,

        bio: profile?.bio || "",

        professionalTitle: doctor.professionalTitle,

        qualifications: doctor.qualifications,

        experienceYears: doctor.experienceYears,

        consultationFees: doctor.consultationFees,

        consultationModes: doctor.consultationModes,

        languages: doctor.languages,

        averageRating: doctor.averageRating,

        totalReviews: doctor.totalReviews,

        isAcceptingPatients: doctor.isAcceptingPatients,

        departments: doctor.departmentIds,
      };
    });

    res.status(200).json({
      success: true,
      message: "Featured doctors retrieved successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// HOME DEPARTMENTS
// GET /api/v1/home/departments
// ============================================

export const getHomeDepartments: RequestHandler = async (_req, res, next) => {
  try {
    const departments = await Department.find({
      isActive: true,
    })
      .select("name slug description icon image sortOrder")
      .sort({
        sortOrder: 1,
        name: 1,
      })
      .lean()
      .exec();

    const data = departments.map((department) => ({
      id: String(department._id),
      name: department.name,
      slug: department.slug,
      description: department.description,
      icon: department.icon || null,
      image: department.image || null,
    }));

    res.status(200).json({
      success: true,
      message: "Departments retrieved successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// HOME METRICS
// GET /api/v1/home/metrics
// ============================================

export const getHomeMetrics: RequestHandler = async (_req, res, next) => {
  try {
    const [verifiedDoctors, doctorStats, appointmentCount] = await Promise.all([
      Doctor.countDocuments({
        verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
      }),

      Doctor.aggregate<{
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
            totalReviews: {
              $sum: "$totalReviews",
            },
            weightedRating: {
              $sum: {
                $multiply: ["$averageRating", "$totalReviews"],
              },
            },
          },
        },
      ]).then((result) => result[0]),

      getDatabase().collection("appointments").countDocuments({}),
    ]);

    const totalReviews = doctorStats?.totalReviews ?? 0;

    const weightedRating = doctorStats?.weightedRating ?? 0;

    const averageRating =
      totalReviews > 0 ? Number((weightedRating / totalReviews).toFixed(1)) : 0;

    res.status(200).json({
      success: true,
      message: "Home metrics retrieved successfully.",
      data: {
        verifiedDoctors,
        totalReviews,
        averageRating,
        appointmentsRecorded: appointmentCount,
      },
    });
  } catch (error) {
    next(error);
  }
};
