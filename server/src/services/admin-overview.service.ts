import Appointment from "../models/appointment.model.js";
import Doctor from "../models/doctor.model.js";
import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";

const ACTIVE_APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "in-progress",
] as const;

const PENDING_PAYMENT_STATUSES = ["initiated", "pending"] as const;

interface RevenueAggregation {
  yearMonth: string;
  revenueMinor: number;
}

interface SpecialtyAggregation {
  name: string;
  doctors: number;
  appointments: number;
}

interface RecentTransactionAggregation {
  _id: string;
  tranId: string;
  amountMinor: number;
  provider: string;
  status: string;
  createdAt: Date;
  patientName?: string;
}

const getRevenueTrend = async () => {
  const now = new Date();

  const startDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
  );

  const endDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  );

  const revenue = await Payment.aggregate<RevenueAggregation>([
    {
      $match: {
        status: "paid",
      },
    },
    {
      $addFields: {
        effectivePaidAt: {
          $ifNull: ["$paidAt", "$createdAt"],
        },
      },
    },
    {
      $match: {
        effectivePaidAt: {
          $gte: startDate,
          $lt: endDate,
        },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: "%Y-%m",
            date: "$effectivePaidAt",
            timezone: "UTC",
          },
        },
        revenueMinor: {
          $sum: "$amountMinor",
        },
      },
    },
    {
      $project: {
        _id: 0,
        yearMonth: "$_id",
        revenueMinor: 1,
      },
    },
  ]);

  const revenueMap = new Map(
    revenue.map((item) => [item.yearMonth, item.revenueMinor])
  );

  return Array.from({ length: 6 }, (_, index) => {
    const month = new Date(
      Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth() + index, 1)
    );

    const yearMonth = [
      month.getUTCFullYear(),
      String(month.getUTCMonth() + 1).padStart(2, "0"),
    ].join("-");

    return {
      label: month.toLocaleString("en-US", {
        month: "short",
        timeZone: "UTC",
      }),
      revenueMinor: revenueMap.get(yearMonth) ?? 0,
    };
  });
};

const getTopSpecialties = async () => {
  const specialties = await Doctor.aggregate<SpecialtyAggregation>([
    {
      $match: {
        verificationStatus: "approved",
      },
    },
    {
      $unwind: "$departmentIds",
    },
    {
      $lookup: {
        from: "departments",
        localField: "departmentIds",
        foreignField: "_id",
        as: "department",
      },
    },
    {
      $unwind: "$department",
    },
    {
      $lookup: {
        from: "appointments",
        let: {
          doctorId: "$_id",
        },
        pipeline: [
          {
            $match: {
              $expr: {
                $eq: ["$doctorId", "$$doctorId"],
              },
            },
          },
          {
            $count: "total",
          },
        ],
        as: "appointmentStats",
      },
    },
    {
      $group: {
        _id: "$department._id",
        name: {
          $first: "$department.name",
        },
        doctors: {
          $sum: 1,
        },
        appointments: {
          $sum: {
            $ifNull: [
              {
                $arrayElemAt: ["$appointmentStats.total", 0],
              },
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        name: 1,
        doctors: 1,
        appointments: 1,
      },
    },
    {
      $sort: {
        appointments: -1,
        doctors: -1,
        name: 1,
      },
    },
    {
      $limit: 5,
    },
  ]);

  return specialties;
};

const getRecentTransactions = async () => {
  const transactions = await Payment.aggregate<RecentTransactionAggregation>([
    {
      $sort: {
        createdAt: -1,
      },
    },
    {
      $limit: 8,
    },
    {
      $lookup: {
        from: "user_profiles",
        localField: "patientId",
        foreignField: "_id",
        as: "patient",
      },
    },
    {
      $unwind: {
        path: "$patient",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: {
          $toString: "$_id",
        },
        tranId: 1,
        amountMinor: 1,
        provider: 1,
        status: 1,
        createdAt: 1,
        patientName: {
          $ifNull: ["$patient.name", "Unknown patient"],
        },
      },
    },
  ]);

  return transactions.map((transaction) => ({
    id: transaction._id,
    transactionId: transaction.tranId,
    patientName: transaction.patientName ?? "Unknown patient",
    amountMinor: transaction.amountMinor,
    provider: transaction.provider,
    status: transaction.status,
    createdAt: transaction.createdAt,
  }));
};

export const getAdminOverview = async () => {
  const [
    totalUsers,
    totalPatients,
    totalDoctors,
    verifiedDoctors,
    pendingDoctorApplications,
    activeAppointments,
    totalAppointments,
    totalRevenue,
    successfulPayments,
    pendingPayments,
    topSpecialties,
    revenueTrend,
    recentTransactions,
  ] = await Promise.all([
    User.countDocuments(),

    User.countDocuments({
      role: "patient",
    }),

    Doctor.countDocuments(),

    Doctor.countDocuments({
      verificationStatus: "approved",
    }),

    Doctor.countDocuments({
      verificationStatus: "pending",
    }),

    Appointment.countDocuments({
      status: {
        $in: ACTIVE_APPOINTMENT_STATUSES,
      },
    }),

    Appointment.countDocuments(),

    Payment.aggregate<{ total: number }>([
      {
        $match: {
          status: "paid",
        },
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: "$amountMinor",
          },
        },
      },
    ]),

    Payment.countDocuments({
      status: "paid",
    }),

    Payment.countDocuments({
      status: {
        $in: PENDING_PAYMENT_STATUSES,
      },
    }),

    getTopSpecialties(),

    getRevenueTrend(),

    getRecentTransactions(),
  ]);

  return {
    stats: {
      totalUsers,
      totalPatients,
      totalDoctors,
      verifiedDoctors,
      pendingDoctorApplications,
      activeAppointments,
      totalAppointments,
      totalRevenueMinor: totalRevenue[0]?.total ?? 0,
      successfulPayments,
      pendingPayments,
    },

    topSpecialties,
    revenueTrend,
    recentTransactions,

    generatedAt: new Date().toISOString(),
  };
};
