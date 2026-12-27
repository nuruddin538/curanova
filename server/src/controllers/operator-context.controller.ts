import { Types } from "mongoose";
import type { RequestHandler } from "express";

import User from "../models/user.model.js";
import Doctor from "../models/doctor.model.js";
import Clinic from "../models/clinic.model.js";

interface AuthUser {
  id: string;
  email: string;
  role: string;
  profileId?: string;
}

interface PopulatedUser {
  _id: Types.ObjectId;
  name?: string;
  email?: string;
}

interface PopulatedDepartment {
  _id: Types.ObjectId;
  name: string;
  slug: string;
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

    const userQuery = authUser.profileId
      ? { _id: authUser.profileId, authUserId: authUser.id }
      : { authUserId: authUser.id };

    const user = await User.findOne({
      ...userQuery,
      role: "operator",
      status: "active",
    })
      .select("_id name email role")
      .lean()
      .exec();

    if (!user) {
      res.status(404).json({
        success: false,
        message: "Active operator profile was not found.",
      });
      return;
    }

    const clinics = await Clinic.find({
      operatorIds: user._id,
      verificationStatus: "approved",
      isActive: true,
    })
      .select("name slug address contact verificationStatus isActive")
      .sort({ name: 1 })
      .lean()
      .exec();

    const clinicIds = clinics.map((clinic) => clinic._id);

    const doctors = clinicIds.length
      ? await Doctor.find({
          clinicIds: { $in: clinicIds },
          verificationStatus: "approved",
        })
          .select(
            "_id userId clinicIds professionalTitle experienceYears isAcceptingPatients departmentIds"
          )
          .populate<{ userId: PopulatedUser | null }>({
            path: "userId",
            select: "name email",
          })
          .populate<{ departmentIds: PopulatedDepartment[] }>({
            path: "departmentIds",
            select: "name slug",
          })
          .lean()
          .exec()
      : [];

    const serializeDoctor = (doctor: (typeof doctors)[number]) => {
      const populatedUser = doctor.userId;
      const populatedDepartments = doctor.departmentIds;

      return {
        id: doctor._id.toString(),
        name: populatedUser?.name ?? "Doctor",
        email: populatedUser?.email ?? "",
        professionalTitle: doctor.professionalTitle,
        experienceYears: doctor.experienceYears,
        isAcceptingPatients: doctor.isAcceptingPatients,
        clinicIds: doctor.clinicIds.map((id) => id.toString()),
        departments: populatedDepartments.map((department) => ({
          id: department._id.toString(),
          name: department.name,
          slug: department.slug,
        })),
      };
    };

    const serializedDoctors = doctors.map(serializeDoctor);

    const doctorsByClinic = clinics.map((clinic) => ({
      clinicId: clinic._id.toString(),
      doctors: serializedDoctors.filter((doctor) =>
        doctor.clinicIds.includes(clinic._id.toString())
      ),
    }));

    res.status(200).json({
      success: true,
      data: {
        operator: {
          id: user._id.toString(),
          name: user.name ?? "",
          email: user.email ?? "",
        },
        clinics: clinics.map((clinic) => ({
          id: clinic._id.toString(),
          name: clinic.name,
          slug: clinic.slug,
          address: clinic.address ?? null,
          contact: clinic.contact ?? null,
        })),
        doctors: serializedDoctors,
        doctorsByClinic,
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
