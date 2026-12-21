import { model, models, Schema, type HydratedDocument } from "mongoose";

export interface IDepartment {
  name: string;
  slug: string;
  description: string;
  icon?: string;
  image?: string;
  isActive: boolean;
  sortOrder: number;
}

export type DepartmentDocument = HydratedDocument<IDepartment>;

const departmentSchema = new Schema<IDepartment>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      maxlength: 100,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 120,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    icon: {
      type: String,
      trim: true,
    },

    image: {
      type: String,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    sortOrder: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "departments",
  }
);

// Search and filtering indexes
departmentSchema.index({
  isActive: 1,
  sortOrder: 1,
});

departmentSchema.index({
  slug: 1,
});

// Prevent model recompilation
const Department =
  models.Department || model<IDepartment>("Department", departmentSchema);

export default Department;
