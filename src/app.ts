import express, { Application, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import userRoutes from "./routes/user.routes";
import teacherRoutes from "./routes/teacher.routes";
import sessionRoutes from "./routes/session.routes";
import { notFound, errorHandler } from "./middlewares/errorHandler";

const app: Application = express();

// Global middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Health check
app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({ success: true, message: "API is healthy" });
});

// Routes
app.use("/users", userRoutes);
app.use("/teachers", teacherRoutes);
app.use("/sessions", sessionRoutes);

// 404 + centralized error handler (must be registered last)
app.use(notFound);
app.use(errorHandler);

export default app;
