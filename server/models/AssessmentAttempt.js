
import mongoose from "mongoose";
const assessmentAnswerSchema = new mongoose.Schema(
  {
    attempt: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AssessmentAttempt",
      required: true,
    },

    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AssessmentQuestion",
      required: true,
    },

    answer: {
      type: String,
      trim: true,
      default: "",
    },

    maxMarks: {
      type: Number,
      required: true,
      min: 0,
    },

    marksObtained: {
      type: Number,
      default: null,
      min: 0,
    },

    isCorrect: {
      type: Boolean,
      default: null,
    },

    evaluationStatus: {
      type: String,
      enum: ["pending", "auto-graded", "evaluated"],
      default: "pending",
    },

    evaluatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    evaluatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

assessmentAnswerSchema.index(
  { attempt: 1, question: 1 },
  { unique: true }
);

export const AssessmentAnswer = mongoose.model(
  "AssessmentAnswer",
  assessmentAnswerSchema
);


const assessmentAttemptSchema = new mongoose.Schema(
  {
    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assessment",
      required: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    attemptNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    totalMarks: {
      type: Number,
      required: true,
      min: 0,
    },

    totalMarksObtained: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: [
        "in-progress",
        "submitted",
        "pending",
        "evaluated",
        "expired",
      ],
      default: "in-progress",
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    deadlineAt: {
      type: Date,
      required: true,
    },

    submittedAt: {
      type: Date,
      default: null,
    },
    submissionFile: {
      originalName: { type: String, default: "" },
      filename: { type: String, default: "" },
      mimetype: { type: String, default: "" },
      size: { type: Number, default: 0 },
      uploadedAt: { type: Date, default: null },
    },
    feedback: { type: String, default: "" },
    evaluatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    evaluatedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

assessmentAttemptSchema.index(
  { assessment: 1, user: 1, attemptNumber: 1 },
  { unique: true }
);

const AssessmentAttempt = mongoose.model(
  "AssessmentAttempt",
  assessmentAttemptSchema
);

export default AssessmentAttempt;
