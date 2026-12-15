
import mongoose from "mongoose";

const assessmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
    },

    instructions: {
      type: String,
      trim: true,
      default: "",
    },

    duration: {
      type: Number,
      required: true,
      min: 1,
    },
    maxAttempts: {
    type: Number,
    required: true,
    default: 1,
    min: 1,
    },

    totalMarks: {
      type: Number,
      default: 0,
      min: 0,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["draft", "published", "closed"],
      default: "draft",
    },
  },
  {
    timestamps: true,
  }
);

assessmentSchema.index({ createdBy: 1, status: 1 });

const Assessment = mongoose.model("Assessment", assessmentSchema);

export default Assessment;
