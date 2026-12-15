
import mongoose from "mongoose";

const assessmentQuestionSchema = new mongoose.Schema(
  {
    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assessment",
      required: true,
    },

    question: {
      type: String,
      required: true,
      trim: true,
    },

    questionType: {
      type: String,
      enum: ["mcq", "text"],
      required: true,
      default: "mcq",
    },

    options: {
      type: [{ type: String, trim: true }],
      default: [],
      validate: {
        validator: function (value) {
          if (this.questionType !== "mcq") {
            return value.length === 0;
          }

          return (
            value.length >= 2 &&
            new Set(value).size === value.length
          );
        },
        message:
          "MCQ must have at least 2 unique options. Text questions cannot have options.",
      },
    },

    correctAnswer: {
      type: String,
      trim: true,
      required: function () {
        return this.questionType === "mcq";
      },
      validate: {
        validator: function (value) {
          if (this.questionType !== "mcq") {
            return !value;
          }

          return this.options.includes(value);
        },
        message: "Correct answer must match one of the MCQ options.",
      },
    },

    weightage: {
      type: Number,
      required: true,
      min: 0.01,
    },

    order: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  {
    timestamps: true,
  }
);

assessmentQuestionSchema.index({ assessment: 1, order: 1 });

const AssessmentQuestion = mongoose.model(
  "AssessmentQuestion",
  assessmentQuestionSchema
);

export default AssessmentQuestion;
