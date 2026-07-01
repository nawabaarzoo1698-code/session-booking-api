import { Router } from "express";
import {
  createSession,
  getAvailableSessions,
  bookSession,
  completeSession,
} from "../controllers/session.controller";

const router = Router();

// NOTE: /available must be declared before /:id-based routes
// so Express doesn't try to match "available" as an :id param.
router.get("/available", getAvailableSessions);

router.post("/", createSession);
router.post("/:id/book", bookSession);
router.patch("/:id/complete", completeSession);

export default router;
