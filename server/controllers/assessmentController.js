
import Assessment from "../models/Assessment.js";
import AssessmentQuestion from "../models/AssessmentQuestion.js";
import User from "../models/User.js";

export const createAssessment = async (req, res) => {
  try {
    const {
      title,
      instructions,
      duration,
      maxAttempts,
      totalMarks,
      assignmentType = "all",
      assignedUsers = [],
    } = req.body;

    // Validate assignment type
    if (!["all", "selected"].includes(assignmentType)) {
      return res.status(400).json({
        message: "Assignment type must be all or selected.",
      });
    }

    let selectedUsers = [];

    if (assignmentType === "selected") {
      if (!Array.isArray(assignedUsers) || assignedUsers.length === 0) {
        return res.status(400).json({
          message: "Please select at least one user.",
        });
      }

      // Remove duplicate IDs
      const uniqueUserIds = [...new Set(assignedUsers.map(String))];

      // Validate MongoDB IDs
      const invalidIds = uniqueUserIds.filter(
        (id) => !/^[0-9a-fA-F]{24}$/.test(id)
      );

      if (invalidIds.length > 0) {
        return res.status(400).json({
          message: "One or more selected user IDs are invalid.",
        });
      }

      // Check that selected users exist and have the user role
      const users = await User.find({
        _id: { $in: uniqueUserIds },
        role: "user",
      }).select("_id");

      if (users.length !== uniqueUserIds.length) {
        return res.status(400).json({
          message: "One or more selected users do not exist.",
        });
      }

      selectedUsers = users.map((user) => user._id);
    }

    const assessment = await Assessment.create({
      title,
      instructions,
      duration,
      maxAttempts,
      createdBy: req.user.id,
      status: "draft",
      totalMarks: Number(totalMarks) || 0,

      // Assignment settings
      assignmentType,
      assignedUsers: selectedUsers,
    });

    return res.status(201).json({
      message: "Assessment created successfully",
      assessment,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

export const updateAssessmentStatus = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.assessmentId);

    if (!assessment) {
      return res.status(404).json({
        message: "Assessment not found.",
      });
    }

    const { status } = req.body;

    if (!["published", "closed"].includes(status)) {
      return res.status(400).json({
        message: "Status must be published or closed.",
      });
    }

    const hasQuestions = await AssessmentQuestion.exists({
      assessment: assessment._id,
    });

    if (status === "published" && !hasQuestions) {
      return res.status(400).json({
        message: "Add at least one question before publishing.",
      });
    }

    if (
      status === "published" &&
      assessment.assignmentType === "selected" &&
      assessment.assignedUsers.length === 0
    ) {
      return res.status(400).json({
        message: "Select at least one user before publishing.",
      });
    }

    assessment.status = status;
    await assessment.save();

    return res.json({
      message: `Assessment ${status} successfully.`,
      assessment,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

export const deleteAssessment = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.assessmentId);

    if (!assessment) {
      return res.status(404).json({
        message: "Assessment not found.",
      });
    }

    if (assessment.status !== "draft") {
      return res.status(400).json({
        message: "Only draft assessments can be deleted.",
      });
    }

    await AssessmentQuestion.deleteMany({
      assessment: assessment._id,
    });

    await assessment.deleteOne();

    return res.json({
      message: "Assessment deleted successfully.",
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

export const getAssessments = async (req, res) => {
  try {
    const assessments = await Assessment.find()
      .populate("createdBy", "name email")
      .populate("assignedUsers", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      assessments,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};
