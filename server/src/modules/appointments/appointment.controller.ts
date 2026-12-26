import type { RequestHandler } from "express";

import { type AuthenticatedUser } from "../../middlewares/auth.middleware.js";

import { USER_ROLES } from "../../config/constants.js";

import { createAppointmentSchema } from "./appointment.validation.js";

import {
  bookAppointment,
  AppointmentBookingError,
} from "./appointment.service.js";

export const createAppointment: RequestHandler = async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthenticatedUser | undefined;

    if (!authUser?.profileId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (authUser.role !== USER_ROLES.PATIENT) {
      res.status(403).json({
        success: false,
        message: "Only patients can book appointments.",
      });
      return;
    }

    const validation = createAppointmentSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message:
          validation.error.issues[0]?.message ??
          "Invalid appointment information.",
      });
      return;
    }

    const appointment = await bookAppointment({
      patientId: authUser.profileId,
      input: validation.data,
    });

    res.status(201).json({
      success: true,
      message: "Appointment booked successfully.",
      data: {
        appointment,
      },
    });
  } catch (error) {
    if (error instanceof AppointmentBookingError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
};
