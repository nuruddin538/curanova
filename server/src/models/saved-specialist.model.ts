import mongoose, {
  Schema,
  Types,
  type HydratedDocument,
  type Model,
} from "mongoose";

export interface ISavedSpecialist {
  patientId: Types.ObjectId;
  doctorId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type SavedSpecialistDocument = HydratedDocument<ISavedSpecialist>;

const savedSpecialistSchema = new Schema<ISavedSpecialist>(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "saved_specialists",
  }
);

savedSpecialistSchema.index(
  { patientId: 1, doctorId: 1 },
  { unique: true, name: "unique_patient_saved_doctor" }
);

const SavedSpecialist: Model<ISavedSpecialist> =
  (mongoose.models.SavedSpecialist as Model<ISavedSpecialist> | undefined) ??
  mongoose.model<ISavedSpecialist>("SavedSpecialist", savedSpecialistSchema);

export default SavedSpecialist;
