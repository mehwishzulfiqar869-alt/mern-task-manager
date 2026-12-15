
import mongoose from "mongoose";

const answerSchema = new mongoose.Schema({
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
});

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

    answers: {
      type: [answerSchema],
      default: [],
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

    submittedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

assessmentAttemptSchema.index({
  assessment: 1,
  user: 1,
  attemptNumber: 1,
});

const AssessmentAttempt = mongoose.model(
  "AssessmentAttempt",
  assessmentAttemptSchema
);

export default AssessmentAttempt;
