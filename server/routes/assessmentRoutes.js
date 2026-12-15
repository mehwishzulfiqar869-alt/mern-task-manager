import express from "express";
import { createAssessment, getAssessments, updateAssessmentStatus, deleteAssessment } from "../controllers/assessmentController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import authorizeAdmin from "../middleware/authorizeAdmin.js";
import { addAssessmentQuestion, getAssessmentQuestions, updateAssessmentQuestion, deleteAssessmentQuestion } from "../controllers/assessmentQuestionController.js";
import { listPublishedAssessments, startAssessmentAttempt, getAttemptQuestions, saveAttemptAnswer, submitAssessmentAttempt, getMyAssessmentAttempts } from "../controllers/assessmentAttemptController.js";

const router = express.Router();

router.post("/", authMiddleware , authorizeAdmin , createAssessment);
router.post(   "/:assessmentId/questions",authMiddleware,authorizeAdmin,addAssessmentQuestion);
router.get("/",authMiddleware,authorizeAdmin,getAssessments);
router.patch("/:assessmentId/status",authMiddleware,authorizeAdmin,updateAssessmentStatus);
router.delete("/:assessmentId",authMiddleware,authorizeAdmin,deleteAssessment);
router.get("/:assessmentId/questions",authMiddleware,authorizeAdmin,getAssessmentQuestions);
router.patch("/:assessmentId/questions/:questionId",authMiddleware,authorizeAdmin,updateAssessmentQuestion);
router.delete("/:assessmentId/questions/:questionId",authMiddleware,authorizeAdmin,deleteAssessmentQuestion);
router.get("/available",authMiddleware,listPublishedAssessments);
router.get("/my-attempts",authMiddleware,getMyAssessmentAttempts);
router.post("/:assessmentId/attempts",authMiddleware,startAssessmentAttempt);
router.get("/attempts/:attemptId",authMiddleware,getAttemptQuestions);
router.put("/attempts/:attemptId/answers",authMiddleware,saveAttemptAnswer);
router.post("/attempts/:attemptId/submit",authMiddleware,submitAssessmentAttempt);
export default router;
