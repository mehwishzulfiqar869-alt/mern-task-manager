
import express from "express";

import {createAssessment,getAssessments,updateAssessmentStatus,deleteAssessment,
} from "../controllers/assessmentController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import authorizeAdmin from "../middleware/authorizeAdmin.js";
import { uploadMcqCsv } from "../middleware/uploadMiddleware.js";

import {addAssessmentQuestion,getAssessmentQuestions,updateAssessmentQuestion,deleteAssessmentQuestion,importMcqCsv
} from "../controllers/assessmentQuestionController.js";

import {listPublishedAssessments,startAssessmentAttempt,getAttemptQuestions,saveAttemptAnswer,submitAssessmentAttempt,getMyAssessmentAttempts,
  getAttemptsForEvaluation,getAttemptForEvaluation,evaluateAssessmentAttempt,
} from "../controllers/assessmentAttemptController.js";

const router = express.Router();

router.post("/", authMiddleware, authorizeAdmin, createAssessment);

router.get("/", authMiddleware, authorizeAdmin, getAssessments);

router.patch("/:assessmentId/status", authMiddleware, authorizeAdmin, updateAssessmentStatus);

router.delete("/:assessmentId",authMiddleware,authorizeAdmin,deleteAssessment);

router.post("/:assessmentId/questions",authMiddleware,authorizeAdmin,addAssessmentQuestion);

router.get("/:assessmentId/questions",authMiddleware,authorizeAdmin,getAssessmentQuestions);
router.patch("/:assessmentId/questions/:questionId",authMiddleware,authorizeAdmin,updateAssessmentQuestion);
router.delete("/:assessmentId/questions/:questionId",authMiddleware,authorizeAdmin,deleteAssessmentQuestion
);

router.get("/available", authMiddleware, listPublishedAssessments);
router.post( "/:assessmentId/questions/import-csv",authMiddleware,authorizeAdmin,  uploadMcqCsv,importMcqCsv
);

router.get("/my-attempts", authMiddleware, getMyAssessmentAttempts);
router.post("/:assessmentId/attempts", authMiddleware, startAssessmentAttempt);

router.get("/attempts/:attemptId",authMiddleware,getAttemptQuestions
);


router.put( "/attempts/:attemptId/answers", authMiddleware, saveAttemptAnswer);
router.post("/attempts/:attemptId/submit",authMiddleware,submitAssessmentAttempt);

router.get( "/admin/attempts", authMiddleware, authorizeAdmin, getAttemptsForEvaluation);

router.get( "/admin/attempts/:attemptId", authMiddleware, authorizeAdmin, getAttemptForEvaluation);
router.patch("/admin/attempts/:attemptId/evaluate",authMiddleware,authorizeAdmin,evaluateAssessmentAttempt);

export default router;
