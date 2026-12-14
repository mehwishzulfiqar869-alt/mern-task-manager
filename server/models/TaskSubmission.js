
import mongoose from "mongoose";

const answerSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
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
      enum: ["auto-graded", "pending","evaluated"],
      required: true,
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
  { _id: true }
);

const taskSubmissionSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    answers: {
      type: [answerSchema],
      required: true,
      validate: {
        validator: (value) => value.length > 0,
        message: "At least one answer is required.",
      },
    },

    totalMarks: {
      type: Number,
      required: true,
      min: 0,
    },

    totalMarksObtained: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: ["pending", "evaluated"],
      default: "pending",
    },

    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

taskSubmissionSchema.index(
  { task: 1, user: 1 },
  { unique: true }
);

const TaskSubmission = mongoose.model("TaskSubmission",taskSubmissionSchema
);

export default TaskSubmission;
