import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  createQuestion,
  getQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
  getQuestionsByTask,
} from "../controllers/questionController.js";

const router = express.Router();
router.use(authMiddleware);

router.post("/", createQuestion);
router.get("/", getQuestions);
router.get("/task/:taskId", getQuestionsByTask);
router.get("/:id", getQuestionById);

router.patch("/:id", updateQuestion);
router.delete("/:id", deleteQuestion);


export default router;