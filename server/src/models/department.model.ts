import { model, models, Schema, type HydratedDocument } from "mongoose";

export interface IDepartment {
  name: string;
  slug: string;
  description: string;
  icon?: string;
  image?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export type DepartmentDocument = HydratedDocument<IDepartment>;

const departmentSchema = new Schema<IDepartment>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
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
      maxlength: 100,
    },

    image: {
      type: String,
      trim: true,
      maxlength: 2048,
    },

    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },

    sortOrder: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Sort order must be an integer.",
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "departments",
  }
);

// Unique indexes
departmentSchema.index(
  { name: 1 },
  { unique: true, name: "unique_department_name" }
);

departmentSchema.index(
  { slug: 1 },
  { unique: true, name: "unique_department_slug" }
);

// Search and filtering index
departmentSchema.index(
  { isActive: 1, sortOrder: 1 },
  { name: "department_active_sort_index" }
);

// Prevent model recompilation
const Department =
  models.Department || model<IDepartment>("Department", departmentSchema);

export default Department;
