import type { RequestHandler, Response } from "express";
import mongoose from "mongoose";

import SavedSpecialist from "../models/saved-specialist.model.js";
import Doctor from "../models/doctor.model.js";
import { DOCTOR_VERIFICATION_STATUS } from "../config/constants.js";

const getPatientId = (res: Response): string | null => {
  const authUser = res.locals.authUser as
    | { profileId?: string; role?: string }
    | undefined;

  return authUser?.profileId ?? null;
};

// Express params may be string, string[] or undefined.
// Accept only a valid string.
const getDoctorId = (value: string | string[] | undefined): string | null => {
  if (typeof value !== "string" || !mongoose.isValidObjectId(value)) {
    return null;
  }

  return value;
};

export const getSavedSpecialists: RequestHandler = async (_req, res, next) => {
  try {
    const patientId = getPatientId(res);

    if (!patientId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const saved = await SavedSpecialist.find({ patientId })
      .sort({ createdAt: -1 })
      .populate({
        path: "doctorId",
        select:
          "professionalTitle experienceYears consultationFees consultationModes averageRating totalReviews verificationStatus isAcceptingPatients departmentIds userId",
        populate: [
          { path: "userId", select: "name avatarUrl" },
          { path: "departmentIds", select: "name slug" },
        ],
      })
      .lean();

    const data = saved
      .filter((item) => item.doctorId && typeof item.doctorId === "object")
      .map((item: any) => {
        const doctor = item.doctorId;

        const user =
          doctor.userId && typeof doctor.userId === "object"
            ? doctor.userId
            : {};

        return {
          savedId: String(item._id),
          savedAt: item.createdAt,
          doctor: {
            id: String(doctor._id),
            name: user.name || "Medical Specialist",
            avatarUrl: user.avatarUrl || null,
            professionalTitle: doctor.professionalTitle,
            experienceYears: doctor.experienceYears,
            consultationFees: doctor.consultationFees,
            consultationModes: doctor.consultationModes,
            averageRating: doctor.averageRating ?? 0,
            totalReviews: doctor.totalReviews ?? 0,
            isAcceptingPatients: Boolean(doctor.isAcceptingPatients),
            verificationStatus: doctor.verificationStatus,
            departments: doctor.departmentIds ?? [],
          },
        };
      });

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getSavedSpecialistIds: RequestHandler = async (
  _req,
  res,
  next
) => {
  try {
    const patientId = getPatientId(res);

    if (!patientId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const saved = await SavedSpecialist.find({ patientId })
      .select("doctorId")
      .lean();

    res.status(200).json({
      success: true,
      data: saved.map((item) => String(item.doctorId)),
    });
  } catch (error) {
    next(error);
  }
};

export const saveSpecialist: RequestHandler = async (req, res, next) => {
  try {
    const patientId = getPatientId(res);
    const doctorId = getDoctorId(req.params.doctorId);

    if (!patientId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (!doctorId) {
      res.status(400).json({
        success: false,
        message: "Invalid doctor reference.",
      });
      return;
    }

    const doctor = await Doctor.findOne({
      _id: doctorId,
      verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
    }).select("_id");

    if (!doctor) {
      res.status(404).json({
        success: false,
        message: "Verified specialist not found.",
      });
      return;
    }

    const existing = await SavedSpecialist.findOne({
      patientId,
      doctorId,
    }).select("_id");

    if (existing) {
      res.status(200).json({
        success: true,
        message: "Specialist is already saved.",
      });
      return;
    }

    try {
      await SavedSpecialist.create({
        patientId,
        doctorId,
      });
    } catch (error: any) {
      if (error?.code === 11000) {
        res.status(200).json({
          success: true,
          message: "Specialist is already saved.",
        });
        return;
      }

      throw error;
    }

    res.status(201).json({
      success: true,
      message: "Specialist saved to your wishlist.",
    });
  } catch (error) {
    next(error);
  }
};

export const removeSavedSpecialist: RequestHandler = async (req, res, next) => {
  try {
    const patientId = getPatientId(res);
    const doctorId = getDoctorId(req.params.doctorId);

    if (!patientId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (!doctorId) {
      res.status(400).json({
        success: false,
        message: "Invalid doctor reference.",
      });
      return;
    }

    await SavedSpecialist.findOneAndDelete({
      patientId,
      doctorId,
    });

    res.status(200).json({
      success: true,
      message: "Specialist removed from your wishlist.",
    });
  } catch (error) {
    next(error);
  }
};
