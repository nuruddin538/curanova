import type { RequestHandler } from "express";
import { Types } from "mongoose";

import { USER_ROLES, DOCTOR_VERIFICATION_STATUS } from "../config/constants.js";
import type { AuthenticatedUser } from "../middlewares/auth.middleware.js";

import User from "../models/user.model.js";
import Doctor from "../models/doctor.model.js";
import Appointment, {
  APPOINTMENT_PAYMENT_STATUS,
} from "../models/appointment.model.js";

// ============================================
// Constants
// ============================================

const ANALYTICS_TIMEZONE = "Asia/Dhaka";

// ============================================
// Get Operator Analytics
// ============================================

export const getOperatorAnalytics: RequestHandler = async (_req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthenticatedUser | undefined;

    if (!authUser?.profileId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (authUser.role !== USER_ROLES.OPERATOR) {
      res.status(403).json({
        success: false,
        message: "Only operators can access this analytics report.",
      });
      return;
    }

    if (!Types.ObjectId.isValid(authUser.profileId)) {
      res.status(401).json({
        success: false,
        message: "Invalid user profile.",
      });
      return;
    }

    // ----------------------------------------
    // 1. Verify internal operator profile
    // ----------------------------------------

    const user = await User.findOne({
      _id: new Types.ObjectId(authUser.profileId),
      authUserId: authUser.id,
      role: USER_ROLES.OPERATOR,
      status: "active",
    })
      .select("_id")
      .lean()
      .exec();

    if (!user) {
      res.status(403).json({
        success: false,
        message: "Active operator profile not found.",
      });
      return;
    }

    // ----------------------------------------
    // 2. Find approved doctor profile
    // ----------------------------------------

    const doctor = await Doctor.findOne({
      userId: user._id,
      verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
    })
      .select("_id professionalTitle averageRating totalReviews")
      .lean()
      .exec();

    if (!doctor) {
      res.status(403).json({
        success: false,
        message: "An approved doctor profile is required.",
      });
      return;
    }

    // ----------------------------------------
    // 3. Calculate date range
    // ----------------------------------------

    const now = new Date();

    const currentMonthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );

    const twelveMonthsAgo = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1)
    );

    // ----------------------------------------
    // 4. Total Revenue Aggregation
    // ----------------------------------------

    const revenuePipeline = [
      {
        $match: {
          doctorId: doctor._id,
          paymentStatus: APPOINTMENT_PAYMENT_STATUS.PAID,
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: "$consultationFee",
          },
          paidAppointments: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalRevenue: {
            $round: ["$totalRevenue", 2],
          },
          paidAppointments: 1,
        },
      },
    ];

    // ----------------------------------------
    // 5. Monthly Appointment Volume
    // ----------------------------------------

    const monthlyVolumePipeline = [
      {
        $match: {
          doctorId: doctor._id,
          appointmentDate: {
            $gte: twelveMonthsAgo,
            $lt: new Date(
              Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
            ),
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$appointmentDate",
              timezone: ANALYTICS_TIMEZONE,
            },
          },
          totalAppointments: {
            $sum: 1,
          },
          completedAppointments: {
            $sum: {
              $cond: [
                {
                  $eq: ["$status", "completed"],
                },
                1,
                0,
              ],
            },
          },
          cancelledAppointments: {
            $sum: {
              $cond: [
                {
                  $eq: ["$status", "cancelled"],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          month: "$_id",
          totalAppointments: 1,
          completedAppointments: 1,
          cancelledAppointments: 1,
        },
      },
      {
        $sort: {
          month: 1 as const,
        },
      },
    ];

    // ----------------------------------------
    // 6. Doctor Rating Aggregation
    // ----------------------------------------

    const ratingPipeline = [
      {
        $match: {
          _id: doctor._id,
        },
      },
      {
        $project: {
          _id: 0,
          doctorId: "$_id",
          professionalTitle: 1,
          averageRating: {
            $ifNull: ["$averageRating", 0],
          },
          totalReviews: {
            $ifNull: ["$totalReviews", 0],
          },
        },
      },
    ];

    // ----------------------------------------
    // 7. Run aggregations concurrently
    // ----------------------------------------

    const [revenueResult, monthlyVolume, ratingResult, appointmentSummary] =
      await Promise.all([
        Appointment.aggregate(revenuePipeline),

        Appointment.aggregate(monthlyVolumePipeline),

        Doctor.aggregate(ratingPipeline),

        Appointment.aggregate([
          {
            $match: {
              doctorId: doctor._id,
            },
          },
          {
            $group: {
              _id: null,
              totalAppointments: {
                $sum: 1,
              },
              pendingAppointments: {
                $sum: {
                  $cond: [
                    {
                      $eq: ["$status", "pending"],
                    },
                    1,
                    0,
                  ],
                },
              },
              confirmedAppointments: {
                $sum: {
                  $cond: [
                    {
                      $eq: ["$status", "confirmed"],
                    },
                    1,
                    0,
                  ],
                },
              },
              completedAppointments: {
                $sum: {
                  $cond: [
                    {
                      $eq: ["$status", "completed"],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
          {
            $project: {
              _id: 0,
              totalAppointments: 1,
              pendingAppointments: 1,
              confirmedAppointments: 1,
              completedAppointments: 1,
            },
          },
        ]),
      ]);

    // ----------------------------------------
    // 8. Normalize results
    // ----------------------------------------

    const revenue = revenueResult[0] ?? {
      totalRevenue: 0,
      paidAppointments: 0,
    };

    const rating = ratingResult[0] ?? {
      doctorId: doctor._id,
      professionalTitle: doctor.professionalTitle,
      averageRating: 0,
      totalReviews: 0,
    };

    const summary = appointmentSummary[0] ?? {
      totalAppointments: 0,
      pendingAppointments: 0,
      confirmedAppointments: 0,
      completedAppointments: 0,
    };

    // ----------------------------------------
    // 9. Send response
    // ----------------------------------------

    res.status(200).json({
      success: true,
      message: "Operator analytics retrieved successfully.",
      data: {
        doctor: {
          id: doctor._id,
          professionalTitle: doctor.professionalTitle,
        },

        revenue: {
          totalRevenue: revenue.totalRevenue,
          currency: "BDT",
          paidAppointments: revenue.paidAppointments,
        },

        appointments: {
          total: summary.totalAppointments,
          pending: summary.pendingAppointments,
          confirmed: summary.confirmedAppointments,
          completed: summary.completedAppointments,
        },

        monthlyVolume: {
          period: "last-12-months",
          timezone: ANALYTICS_TIMEZONE,
          data: monthlyVolume,
        },

        ratings: {
          averageRating: rating.averageRating,
          totalReviews: rating.totalReviews,
        },

        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};
