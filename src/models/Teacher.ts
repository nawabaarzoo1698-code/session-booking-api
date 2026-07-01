import { Schema, model, Document } from "mongoose";

export interface ITeacher extends Document {
  fullName: string;
  email: string;
  specialization: string;
  experience: number;
  createdAt: Date;
  updatedAt: Date;
}

const teacherSchema = new Schema<ITeacher>(
  {
    fullName: {
      type: String,
      required: [true, "fullName is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    specialization: {
      type: String,
      required: [true, "specialization is required"],
      trim: true,
    },
    experience: {
      type: Number,
      required: [true, "experience is required"],
      min: 0,
    },
  },
  { timestamps: true }
);

export default model<ITeacher>("Teacher", teacherSchema);
