import type { RequestHandler } from "express";
import { Types } from "mongoose";
import User from "../models/user.model.js";
import Clinic from "../models/clinic.model.js";
import Doctor from "../models/doctor.model.js";
import Appointment from "../models/appointment.model.js";

const ANALYTICS_TIMEZONE = "Asia/Dhaka";

export const getOperatorAnalytics: RequestHandler = async (req, res, next) => {
  try {
    const auth = res.locals.authUser as
      | { id?: string; profileId?: string; role?: string }
      | undefined;
    if (!auth?.id || auth.role !== "operator") {
      res
        .status(403)
        .json({
          success: false,
          message: "Only operators can access this analytics report.",
        });
      return;
    }
    const user = await User.findOne({
      ...(auth.profileId && Types.ObjectId.isValid(auth.profileId)
        ? { _id: auth.profileId }
        : { authUserId: auth.id }),
      authUserId: auth.id,
      role: "operator",
      status: "active",
    })
      .select("_id")
      .lean()
      .exec();
    if (!user) {
      res
        .status(403)
        .json({
          success: false,
          message: "Active operator profile not found.",
        });
      return;
    }
    const clinics = await Clinic.find({
      operatorIds: user._id,
      verificationStatus: "approved",
      isActive: true,
    })
      .select("_id")
      .lean()
      .exec();
    const clinicIds = clinics.map((clinic) => clinic._id);
    const requestedClinicId =
      typeof req.query.clinicId === "string" ? req.query.clinicId : undefined;
    let clinicFilter: any = { $in: clinicIds };
    if (requestedClinicId) {
      if (
        !Types.ObjectId.isValid(requestedClinicId) ||
        !clinicIds.some((id) => id.toString() === requestedClinicId)
      ) {
        res
          .status(404)
          .json({
            success: false,
            message: "Clinic not found or not accessible.",
          });
        return;
      }
      clinicFilter = new Types.ObjectId(requestedClinicId);
    }
    const match = { clinicId: clinicFilter };
    const now = new Date();
    const twelveMonthsAgo = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1)
    );
    const monthEnd = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
    );
    const [revenue, monthlyVolume, summary, doctors] = await Promise.all([
      Appointment.aggregate([
        { $match: { ...match, paymentStatus: "paid" } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$consultationFee" },
            paidAppointments: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            totalRevenue: { $round: ["$totalRevenue", 2] },
            paidAppointments: 1,
          },
        },
      ]),
      Appointment.aggregate([
        {
          $match: {
            ...match,
            appointmentDate: { $gte: twelveMonthsAgo, $lt: monthEnd },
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
            totalAppointments: { $sum: 1 },
            completedAppointments: {
              $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
            },
            cancelledAppointments: {
              $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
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
        { $sort: { month: 1 } },
      ]),
      Appointment.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            totalAppointments: { $sum: 1 },
            pendingAppointments: {
              $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
            },
            confirmedAppointments: {
              $sum: { $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0] },
            },
            completedAppointments: {
              $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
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
      Doctor.find({ clinicIds: clinicFilter, verificationStatus: "approved" })
        .select("averageRating totalReviews")
        .lean()
        .exec(),
    ]);
    const ratingTotals = doctors.reduce(
      (acc, doctor) => ({
        averageRating: acc.averageRating + (doctor.averageRating ?? 0),
        totalReviews: acc.totalReviews + (doctor.totalReviews ?? 0),
        ratedDoctors:
          acc.ratedDoctors + ((doctor.totalReviews ?? 0) > 0 ? 1 : 0),
      }),
      { averageRating: 0, totalReviews: 0, ratedDoctors: 0 }
    );
    const normalizedRevenue = revenue[0] ?? {
      totalRevenue: 0,
      paidAppointments: 0,
    };
    const normalizedSummary = summary[0] ?? {
      totalAppointments: 0,
      pendingAppointments: 0,
      confirmedAppointments: 0,
      completedAppointments: 0,
    };
    res.status(200).json({
      success: true,
      message: "Operator clinic analytics retrieved successfully.",
      data: {
        clinicCount: requestedClinicId ? 1 : clinicIds.length,
        revenue: {
          totalRevenue: normalizedRevenue.totalRevenue,
          currency: "BDT",
          paidAppointments: normalizedRevenue.paidAppointments,
        },
        appointments: {
          total: normalizedSummary.totalAppointments,
          pending: normalizedSummary.pendingAppointments,
          confirmed: normalizedSummary.confirmedAppointments,
          completed: normalizedSummary.completedAppointments,
        },
        monthlyVolume: {
          period: "last-12-months",
          timezone: ANALYTICS_TIMEZONE,
          data: monthlyVolume,
        },
        ratings: {
          averageRating: ratingTotals.ratedDoctors
            ? ratingTotals.averageRating / ratingTotals.ratedDoctors
            : 0,
          totalReviews: ratingTotals.totalReviews,
        },
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};
