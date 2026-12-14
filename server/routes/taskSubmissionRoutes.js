
import express from "express";
import {
  submitTaskAnswers,
  evaluateTextAnswer,
   getTaskSubmissions,
   getQuestionsByTask,
} from "../controllers/taskSubmissionController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import  authorizeAdmin  from "../middleware/authorizeAdmin.js";

const router = express.Router();
router.post("/", authMiddleware, submitTaskAnswers);
router.patch(
  "/evaluate",
  authMiddleware,
  authorizeAdmin,
  evaluateTextAnswer
);
router.get("/:taskId", authMiddleware, getTaskSubmissions);
router.get("/questions/:taskId",authMiddleware,getQuestionsByTask
);

export default router;
