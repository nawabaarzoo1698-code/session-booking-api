import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import Session, { SessionStatus } from "../models/Session";
import Teacher from "../models/Teacher";
import User from "../models/User";
import ApiError from "../utils/ApiError";

/**
 * @route   POST /sessions
 * @desc    Create a new session for a teacher. Default status: AVAILABLE.
 *          Validates teacher exists and endTime > startTime.
 */
export const createSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { teacherId, startTime, endTime } = req.body;

    if (!teacherId || !startTime || !endTime) {
      throw new ApiError(400, "teacherId, startTime and endTime are required");
    }

    if (!mongoose.Types.ObjectId.isValid(teacherId)) {
      throw new ApiError(400, "Invalid teacherId");
    }

    const teacher = await Teacher.findById(teacherId);
    if (!teacher) {
      throw new ApiError(404, "Teacher not found");
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new ApiError(400, "startTime and endTime must be valid dates");
    }

    if (end <= start) {
      throw new ApiError(400, "endTime must be greater than startTime");
    }

    const session = await Session.create({
      teacherId,
      startTime: start,
      endTime: end,
      status: SessionStatus.AVAILABLE,
    });

    res.status(201).json({
      success: true,
      message: "Session created successfully",
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /sessions/available?dateTimestamp={timestamp}
 * @desc    Return all AVAILABLE sessions for the supplied date.
 *          Implemented using the MongoDB Aggregation Pipeline.
 */
export const getAvailableSessions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { dateTimestamp } = req.query;

    if (!dateTimestamp) {
      throw new ApiError(400, "dateTimestamp query param is required");
    }

    const timestampNum = Number(dateTimestamp);
    if (isNaN(timestampNum)) {
      throw new ApiError(400, "dateTimestamp must be a valid numeric timestamp");
    }

    const targetDate = new Date(timestampNum);
    if (isNaN(targetDate.getTime())) {
      throw new ApiError(400, "dateTimestamp does not resolve to a valid date");
    }

    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const sessions = await Session.aggregate([
      {
        $match: {
          status: SessionStatus.AVAILABLE,
          startTime: { $gte: startOfDay, $lte: endOfDay },
        },
      },
      {
        $lookup: {
          from: "teachers",
          localField: "teacherId",
          foreignField: "_id",
          as: "teacher",
        },
      },
      { $unwind: "$teacher" },
      {
        $project: {
          teacherId: 1,
          startTime: 1,
          endTime: 1,
          status: 1,
          createdAt: 1,
          updatedAt: 1,
          "teacher._id": 1,
          "teacher.fullName": 1,
          "teacher.specialization": 1,
          "teacher.experience": 1,
        },
      },
      { $sort: { startTime: 1 } },
    ]);

    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /sessions/:id/book
 * @desc    Book an AVAILABLE session for a user.
 */
export const bookSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, "Invalid session id");
    }

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      throw new ApiError(400, "A valid userId is required");
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const session = await Session.findById(id);
    if (!session) {
      throw new ApiError(404, "Session not found");
    }

    if (session.status !== SessionStatus.AVAILABLE) {
      throw new ApiError(
        409,
        `Session cannot be booked because its current status is ${session.status}`
      );
    }

    session.status = SessionStatus.BOOKED;
    session.userId = userId;
    await session.save();

    res.status(200).json({
      success: true,
      message: "Session booked successfully",
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /sessions/:id/complete
 * @desc    Mark a BOOKED session as COMPLETED.
 */
export const completeSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, "Invalid session id");
    }

    const session = await Session.findById(id);
    if (!session) {
      throw new ApiError(404, "Session not found");
    }

    if (session.status !== SessionStatus.BOOKED) {
      throw new ApiError(
        409,
        `Only BOOKED sessions can be marked as completed. Current status: ${session.status}`
      );
    }

    session.status = SessionStatus.COMPLETED;
    session.completedAt = new Date();
    await session.save();

    res.status(200).json({
      success: true,
      message: "Session marked as completed",
      data: session,
    });
  } catch (error) {
    next(error);
  }
};
