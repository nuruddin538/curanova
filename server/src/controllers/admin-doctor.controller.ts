import type { RequestHandler, Response } from "express";
import mongoose from "mongoose";

import User from "../models/user.model.js";
import Doctor from "../models/doctor.model.js";

interface AuthUser {
  id: string;
  email: string;
  role: string;
}

const getAuthUser = (res: Response): AuthUser | null => {
  const authUser = res.locals.authUser as AuthUser | undefined;

  if (!authUser?.id || !authUser.role) {
    return null;
  }

  return authUser;
};

const getAdmin = async (res: Response) => {
  const authUser = getAuthUser(res);

  if (!authUser || authUser.role !== "admin") {
    return null;
  }

  return User.findOne({
    authUserId: authUser.id,
    role: "admin",
    status: "active",
  });
};

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getAdminDoctors: RequestHandler = async (req, res) => {
  try {
    const admin = await getAdmin(res);

    if (!admin) {
      res.status(403).json({
        success: false,
        message: "Admin access is required.",
      });
      return;
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "").trim();

    const filter: Record<string, unknown> = {};

    if (["pending", "approved", "rejected"].includes(status)) {
      filter.verificationStatus = status;
    }

    if (search) {
      const safeSearch = escapeRegex(search);

      const matchingUsers = await User.find({
        $or: [
          { name: { $regex: safeSearch, $options: "i" } },
          { email: { $regex: safeSearch, $options: "i" } },
        ],
      }).select("_id");

      const userIds = matchingUsers.map((user) => user._id);

      filter.$or = [
        {
          professionalTitle: {
            $regex: safeSearch,
            $options: "i",
          },
        },
        {
          licenseNumber: {
            $regex: safeSearch,
            $options: "i",
          },
        },
        {
          userId: {
            $in: userIds,
          },
        },
      ];
    }

    const [doctors, total] = await Promise.all([
      Doctor.find(filter)
        .populate({
          path: "userId",
          select: "name email phoneNumber avatarUrl status role",
        })
        .populate({
          path: "departmentIds",
          select: "name",
        })
        .populate({
          path: "specialistVerifiedBy",
          select: "name email",
        })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Doctor.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: doctors,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin get doctors error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve doctor records.",
    });
  }
};

export const getAdminDoctorDetails: RequestHandler = async (req, res) => {
  try {
    const admin = await getAdmin(res);

    if (!admin) {
      res.status(403).json({
        success: false,
        message: "Admin access is required.",
      });
      return;
    }

    const { doctorId } = req.params;

    if (!mongoose.isValidObjectId(doctorId)) {
      res.status(400).json({
        success: false,
        message: "Invalid doctor ID.",
      });
      return;
    }

    const doctor = await Doctor.findById(doctorId)
      .populate({
        path: "userId",
        select: "name email phoneNumber avatarUrl status role createdAt",
      })
      .populate({
        path: "departmentIds",
        select: "name",
      })
      .populate({
        path: "clinicIds",
        select: "name address",
      })
      .populate({
        path: "reviewedBy",
        select: "name email",
      })
      .populate({
        path: "specialistVerifiedBy",
        select: "name email",
      })
      .lean();

    if (!doctor) {
      res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: doctor,
    });
  } catch (error) {
    console.error("Admin doctor details error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve doctor details.",
    });
  }
};

export const updateSpecialistVerification: RequestHandler = async (
  req,
  res
) => {
  try {
    const admin = await getAdmin(res);

    if (!admin) {
      res.status(403).json({
        success: false,
        message: "Admin access is required.",
      });
      return;
    }

    const { doctorId } = req.params;

    const { isSpecialistVerified } = req.body as {
      isSpecialistVerified?: boolean;
    };

    if (!mongoose.isValidObjectId(doctorId)) {
      res.status(400).json({
        success: false,
        message: "Invalid doctor ID.",
      });
      return;
    }

    if (typeof isSpecialistVerified !== "boolean") {
      res.status(400).json({
        success: false,
        message: "isSpecialistVerified must be a boolean.",
      });
      return;
    }

    const doctor = await Doctor.findById(doctorId);

    if (!doctor) {
      res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
      return;
    }

    if (doctor.verificationStatus !== "approved" && isSpecialistVerified) {
      res.status(409).json({
        success: false,
        message: "Only approved doctors can receive specialist verification.",
      });
      return;
    }

    doctor.isSpecialistVerified = isSpecialistVerified;

    doctor.specialistVerifiedBy = isSpecialistVerified ? admin._id : undefined;

    doctor.specialistVerifiedAt = isSpecialistVerified ? new Date() : undefined;

    await doctor.save();

    res.status(200).json({
      success: true,
      message: isSpecialistVerified
        ? "Specialist verification enabled."
        : "Specialist verification disabled.",
      data: {
        doctorId: doctor._id,
        isSpecialistVerified: doctor.isSpecialistVerified,
        specialistVerifiedBy: doctor.specialistVerifiedBy,
        specialistVerifiedAt: doctor.specialistVerifiedAt,
      },
    });
  } catch (error) {
    console.error("Specialist verification error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update specialist verification.",
    });
  }
};

export const updateDoctorBookingStatus: RequestHandler = async (req, res) => {
  try {
    const admin = await getAdmin(res);

    if (!admin) {
      res.status(403).json({
        success: false,
        message: "Admin access is required.",
      });
      return;
    }

    const { doctorId } = req.params;
    const { isAcceptingPatients } = req.body as {
      isAcceptingPatients?: boolean;
    };

    if (!mongoose.isValidObjectId(doctorId)) {
      res.status(400).json({
        success: false,
        message: "Invalid doctor ID.",
      });
      return;
    }

    if (typeof isAcceptingPatients !== "boolean") {
      res.status(400).json({
        success: false,
        message: "isAcceptingPatients must be a boolean.",
      });
      return;
    }

    const doctor = await Doctor.findById(doctorId).select(
      "userId verificationStatus isAcceptingPatients"
    );

    if (!doctor) {
      res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
      return;
    }

    if (isAcceptingPatients) {
      if (doctor.verificationStatus !== "approved") {
        res.status(409).json({
          success: false,
          message: "Only approved doctors can accept bookings.",
        });
        return;
      }

      const user = await User.findById(doctor.userId).select("status");

      if (!user || user.status !== "active") {
        res.status(409).json({
          success: false,
          message:
            "The doctor account must be active before bookings can be enabled.",
        });
        return;
      }
    }

    doctor.isAcceptingPatients = isAcceptingPatients;
    await doctor.save();

    res.status(200).json({
      success: true,
      message: isAcceptingPatients
        ? "Doctor is now accepting bookings."
        : "Doctor is no longer accepting bookings.",
      data: {
        doctorId: doctor._id,
        isAcceptingPatients: doctor.isAcceptingPatients,
      },
    });
  } catch (error) {
    console.error("Admin update doctor booking status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update doctor booking status.",
    });
  }
};

export const updateDoctorAccountStatus: RequestHandler = async (req, res) => {
  try {
    const admin = await getAdmin(res);

    if (!admin) {
      res.status(403).json({
        success: false,
        message: "Admin access is required.",
      });
      return;
    }

    const { doctorId } = req.params;

    const { status } = req.body as {
      status?: "active" | "suspended";
    };

    if (!mongoose.isValidObjectId(doctorId)) {
      res.status(400).json({
        success: false,
        message: "Invalid doctor ID.",
      });
      return;
    }

    if (status !== "active" && status !== "suspended") {
      res.status(400).json({
        success: false,
        message: "Status must be active or suspended.",
      });
      return;
    }

    const doctor = await Doctor.findById(doctorId).select("userId");

    if (!doctor) {
      res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
      return;
    }

    const user = await User.findById(doctor.userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "Doctor user profile not found.",
      });
      return;
    }

    if (user.role === "admin") {
      res.status(403).json({
        success: false,
        message: "Admin accounts cannot be suspended through this action.",
      });
      return;
    }

    user.status = status;
    await user.save();

    if (status === "suspended") {
      await Doctor.updateOne(
        { _id: doctor._id },
        {
          $set: {
            isAcceptingPatients: false,
          },
        }
      );
    }

    res.status(200).json({
      success: true,
      message:
        status === "suspended"
          ? "Doctor account suspended."
          : "Doctor account reactivated.",
      data: {
        doctorId: doctor._id,
        userId: user._id,
        status: user.status,
      },
    });
  } catch (error) {
    console.error("Doctor account status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update doctor account status.",
    });
  }
};
