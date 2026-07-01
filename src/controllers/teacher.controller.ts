import { Request, Response, NextFunction } from "express";
import Teacher from "../models/Teacher";
import ApiError from "../utils/ApiError";

/**
 * @route   POST /teachers
 * @desc    Create a new teacher.
 *          Not explicitly required by the assignment spec, but a teacher
 *          must exist before a session can be created, so this endpoint
 *          is provided to make the API testable end-to-end.
 */
export const createTeacher = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { fullName, email, specialization, experience } = req.body;

    if (!fullName || !email || !specialization || experience === undefined) {
      throw new ApiError(
        400,
        "fullName, email, specialization and experience are required"
      );
    }

    const existingTeacher = await Teacher.findOne({ email: email.toLowerCase().trim() });
    if (existingTeacher) {
      throw new ApiError(409, "A teacher with this email already exists");
    }

    const teacher = await Teacher.create({
      fullName,
      email,
      specialization,
      experience,
    });

    res.status(201).json({
      success: true,
      message: "Teacher created successfully",
      data: teacher,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /teachers
 * @desc    List all teachers (helper endpoint for testing/Postman convenience)
 */
export const getTeachers = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const teachers = await Teacher.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: teachers,
    });
  } catch (error) {
    next(error);
  }
};
