
import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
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
      validate: [
        {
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
      ],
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
    default: null,
    min: [0.01, "Weightage must be greater than zero."],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
  },
  { timestamps: true }
);

questionSchema.index({ task: 1 });

const Question = mongoose.model("Question", questionSchema);

export default Question;
