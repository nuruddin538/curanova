import type { RequestHandler } from "express";
import mongoose, { Types } from "mongoose";

import Doctor from "../../models/doctor.model.js";
import User from "../../models/user.model.js";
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

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseNumber = (value: unknown, fallback: number): number => {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;
};

export const getAllDoctors: RequestHandler = async (req, res, next) => {
  try {
    const page = Math.max(1, Math.floor(parseNumber(req.query.page, 1)));

    const limit = Math.min(
      24,
      Math.max(1, Math.floor(parseNumber(req.query.limit, 12)))
    );

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().slice(0, 100)
        : "";

    const department =
      typeof req.query.department === "string"
        ? req.query.department.trim()
        : "";

    const city =
      typeof req.query.city === "string"
        ? req.query.city.trim().slice(0, 100)
        : "";

    const minFee = Math.max(0, parseNumber(req.query.minFee, 0));

    const maxFee = Math.max(
      0,
      parseNumber(req.query.maxFee, Number.MAX_SAFE_INTEGER)
    );

    const minRating = Math.min(
      5,
      Math.max(0, parseNumber(req.query.minRating, 0))
    );

    const sort = typeof req.query.sort === "string" ? req.query.sort : "rating";

    const filter: Record<string, unknown> = {
      verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
      isAcceptingPatients: true,
      "consultationFees.online": {
        $gte: minFee,
        $lte: maxFee,
      },
      averageRating: {
        $gte: minRating,
      },
    };

    // Search by department
    if (department) {
      if (!Types.ObjectId.isValid(department)) {
        res.status(400).json({
          success: false,
          message: "Invalid department filter.",
        });
        return;
      }

      filter.departmentIds = new Types.ObjectId(department);
    }

    // Search by city using clinic location data.
    if (city) {
      const cityRegex = new RegExp(escapeRegex(city), "i");

      const clinics = await getDatabase()
        .collection("clinics")
        .find(
          {
            $or: [
              { city: cityRegex },
              { address: cityRegex },
              { "location.city": cityRegex },
              { "location.address": cityRegex },
            ],
          },
          {
            projection: { _id: 1 },
          }
        )
        .toArray();

      const clinicIds = clinics.map((clinic) => clinic._id);

      if (clinicIds.length === 0) {
        res.status(200).json({
          success: true,
          message: "No doctors found for this city.",
          data: [],
          pagination: {
            page,
            limit,
            total: 0,
            totalPages: 0,
          },
        });
        return;
      }

      filter.clinicIds = {
        $in: clinicIds,
      };
    }

    // Search doctor names through Better Auth users.
    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), "i");

      const authUsers = await getDatabase()
        .collection<BetterAuthUser>("user")
        .find(
          {
            $or: [{ name: searchRegex }, { email: searchRegex }],
          },
          {
            projection: { _id: 1 },
          }
        )
        .toArray();

      const authUserIds = authUsers.map((user) => user._id);

      const profiles = authUserIds.length
        ? await User.find({
            authUserId: { $in: authUserIds },
          })
            .select("_id")
            .lean()
            .exec()
        : [];

      const profileIds = profiles.map((profile) => profile._id);

      const matchingDepartments = await Department.find({
        name: searchRegex,
        isActive: true,
      })
        .select("_id")
        .lean()
        .exec();

      const departmentIds = matchingDepartments.map((item) => item._id);

      const searchConditions: Record<string, unknown>[] = [
        { professionalTitle: searchRegex },
      ];

      if (profileIds.length) {
        searchConditions.push({
          userId: { $in: profileIds },
        });
      }

      if (departmentIds.length) {
        searchConditions.push({
          departmentIds: { $in: departmentIds },
        });
      }

      filter.$or = searchConditions;
    }

    let sortOption: Record<string, 1 | -1> = {
      averageRating: -1,
      totalReviews: -1,
    };

    if (sort === "experience") {
      sortOption = {
        experienceYears: -1,
        averageRating: -1,
      };
    } else if (sort === "fee-low") {
      sortOption = {
        "consultationFees.online": 1,
      };
    } else if (sort === "fee-high") {
      sortOption = {
        "consultationFees.online": -1,
      };
    } else if (sort === "reviews") {
      sortOption = {
        totalReviews: -1,
        averageRating: -1,
      };
    }

    const skip = (page - 1) * limit;

    const [doctors, total] = await Promise.all([
      Doctor.find(filter)
        .populate({
          path: "userId",
          select: "authUserId avatarUrl bio",
        })
        .populate({
          path: "departmentIds",
          select: "name slug icon image",
        })
        .populate({
          path: "clinicIds",
          select: "name",
        })
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),

      Doctor.countDocuments(filter).exec(),
    ]);

    const authUserIds = doctors
      .map((doctor) => {
        const profile = doctor.userId as unknown as {
          authUserId?: string;
        } | null;

        return profile?.authUserId;
      })
      .filter((id): id is string => Boolean(id));

    const authUsers = authUserIds.length
      ? await getDatabase()
          .collection<BetterAuthUser>("user")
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
        avatarUrl: authUser?.image || profile?.avatarUrl || null,
        professionalTitle: doctor.professionalTitle,
        qualifications: doctor.qualifications,
        experienceYears: doctor.experienceYears,
        consultationFees: doctor.consultationFees,
        consultationModes: doctor.consultationModes,
        languages: doctor.languages,
        averageRating: doctor.averageRating,
        totalReviews: doctor.totalReviews,
        departments: doctor.departmentIds,
        clinics: doctor.clinicIds,
      };
    });

    res.status(200).json({
      success: true,
      message: "Doctors retrieved successfully.",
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
