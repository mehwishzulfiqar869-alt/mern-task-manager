import express from "express";
import { createAssessment, getAssessments, updateAssessmentStatus, deleteAssessment, uploadAssessmentDocument, downloadAssessmentDocument } from "../controllers/assessmentController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import authorizeAdmin from "../middleware/authorizeAdmin.js";
import { uploadAssessmentFile, uploadMcqCsv } from "../middleware/uploadMiddleware.js";
import { addAssessmentQuestion, importMcqCsv, getAssessmentQuestions, updateAssessmentQuestion, deleteAssessmentQuestion } from "../controllers/assessmentQuestionController.js";
import { listPublishedAssessments, startAssessmentAttempt, getAttemptQuestions, saveAttemptAnswer, 
submitAssessmentAttempt, getMyAssessmentAttempts,getAttemptsForEvaluation,
  getAttemptForEvaluation,
  evaluateAssessmentAttempt, uploadAttemptSubmission, downloadAttemptSubmission } from "../controllers/assessmentAttemptController.js";

const router = express.Router();

router.post("/", authMiddleware , authorizeAdmin , createAssessment);
router.post("/:assessmentId/file", authMiddleware, authorizeAdmin, uploadAssessmentFile, uploadAssessmentDocument);
router.get("/:assessmentId/file", authMiddleware, downloadAssessmentDocument);
router.post(   "/:assessmentId/questions",authMiddleware,authorizeAdmin,addAssessmentQuestion);
router.post("/:assessmentId/questions/import-csv", authMiddleware, authorizeAdmin, uploadMcqCsv, importMcqCsv);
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
router.post("/attempts/:attemptId/file",authMiddleware,uploadAssessmentFile,uploadAttemptSubmission);
router.get("/attempts/:attemptId/file",authMiddleware,downloadAttemptSubmission);
router.put("/attempts/:attemptId/answers",authMiddleware,saveAttemptAnswer);
router.post("/attempts/:attemptId/submit",authMiddleware,submitAssessmentAttempt);

router.get("/admin/attempts",authMiddleware,authorizeAdmin,getAttemptsForEvaluation
);

router.get("/admin/attempts/:attemptId",authMiddleware,authorizeAdmin,getAttemptForEvaluation
);

router.patch("/admin/attempts/:attemptId/evaluate",authMiddleware,authorizeAdmin,evaluateAssessmentAttempt
);
export default router;
