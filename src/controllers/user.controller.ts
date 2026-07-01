import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import User from "../models/User";
import Session from "../models/Session";
import ApiError from "../utils/ApiError";

/**
 * @route   POST /users
 * @desc    Create a new user (email must be unique)
 */
export const createUser = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { fullName, email, phone } = req.body;

    if (!fullName || !email || !phone) {
      throw new ApiError(400, "fullName, email and phone are required");
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      throw new ApiError(409, "A user with this email already exists");
    }

    const user = await User.create({ fullName, email, phone });

    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /users/:id/sessions
 * @desc    Return all sessions for a user split into Upcoming and Completed
 *          Implemented using the MongoDB Aggregation Pipeline ($facet).
 */
export const getUserSessions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, "Invalid user id");
    }

    const user = await User.findById(id);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const userObjectId = new mongoose.Types.ObjectId(id);

    const result = await Session.aggregate([
      { $match: { userId: userObjectId } },
      {
        $lookup: {
          from: "teachers",
          localField: "teacherId",
          foreignField: "_id",
          as: "teacher",
        },
      },
      { $unwind: { path: "$teacher", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          teacherId: 1,
          userId: 1,
          startTime: 1,
          endTime: 1,
          status: 1,
          completedAt: 1,
          createdAt: 1,
          updatedAt: 1,
          "teacher._id": 1,
          "teacher.fullName": 1,
          "teacher.specialization": 1,
          "teacher.experience": 1,
        },
      },
      {
        $facet: {
          upcomingSessions: [
            { $match: { status: "BOOKED" } },
            { $sort: { startTime: 1 } },
          ],
          completedSessions: [
            { $match: { status: "COMPLETED" } },
            { $sort: { completedAt: -1 } },
          ],
        },
      },
    ]);

    const { upcomingSessions, completedSessions } = result[0] || {
      upcomingSessions: [],
      completedSessions: [],
    };

    res.status(200).json({
      success: true,
      data: {
        upcomingSessions,
        completedSessions,
      },
    });
  } catch (error) {
    next(error);
  }
};
