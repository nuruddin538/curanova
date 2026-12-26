import type { RequestHandler } from "express";

import User from "../models/user.model.js";
import Doctor from "../models/doctor.model.js";

interface AuthUser {
  id: string;
  email: string;
  role: string;
}

export const getOperatorContext: RequestHandler = async (_req, res) => {
  try {
    const authUser = res.locals.authUser as AuthUser | undefined;

    if (!authUser || authUser.role !== "operator") {
      res.status(403).json({
        success: false,
        message: "Operator access is required.",
      });
      return;
    }

    const user = await User.findOne({
      authUserId: authUser.id,
      role: "operator",
      status: "active",
    }).select("_id name email role");

    if (!user) {
      res.status(404).json({
        success: false,
        message: "Active operator profile was not found.",
      });
      return;
    }

    const doctor = await Doctor.findOne({
      userId: user._id,
      verificationStatus: "approved",
    })
      .populate({
        path: "clinicIds",
        select: "name slug address contact verificationStatus isActive",
      })
      .lean();

    if (!doctor) {
      res.status(404).json({
        success: false,
        message: "Approved doctor profile was not found.",
      });
      return;
    }

    const populatedClinics = doctor.clinicIds as unknown as Array<{
      _id: { toString(): string };
      name: string;
      slug: string;
      address?: unknown;
      contact?: unknown;
      verificationStatus: string;
      isActive: boolean;
    }>;

    const clinics = populatedClinics
      .filter(
        (clinic) => clinic.verificationStatus === "approved" && clinic.isActive
      )
      .map((clinic) => ({
        id: clinic._id.toString(),
        name: clinic.name,
        slug: clinic.slug,
        address: clinic.address ?? null,
        contact: clinic.contact ?? null,
      }));

    res.status(200).json({
      success: true,
      data: {
        operator: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
        },
        doctor: {
          id: doctor._id.toString(),
          professionalTitle: doctor.professionalTitle,
          experienceYears: doctor.experienceYears,
          isAcceptingPatients: doctor.isAcceptingPatients,
        },
        clinics,
      },
    });
  } catch (error) {
    console.error("Get operator context error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load operator context.",
    });
  }
};
