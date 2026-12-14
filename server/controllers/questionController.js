
import Question from "../models/Question.js";
import Task from "../models/task.js";
export const createQuestion = async (req, res) => {
  try {
    const {
      question,
      questionType,
      options,
      correctAnswer,
    } = req.body;

    const type = questionType || "mcq";

    if (!["mcq", "text"].includes(type)) {
      return res.status(400).json({
        message: "Invalid question type",
      });
    }

    if (type === "mcq") {
      if (!Array.isArray(options) || options.length < 2) {
        return res.status(400).json({
          message: "MCQ must have at least 2 options",
        });
      }

      if (!options.includes(correctAnswer)) {
        return res.status(400).json({
          message: "Correct answer must match one of the options",
        });
      }
    }

    const newQuestion = await Question.create({
      question,
      questionType: type,
      options: type === "mcq" ? options : [],
      correctAnswer: type === "mcq" ? correctAnswer : undefined,
      createdBy: req.user.id,
    });

    return res.status(201).json({
      message: "Question created successfully",
      question: newQuestion,
    });

  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

export const getQuestions = async (req, res) => {
  try {
    const questions = await Question.find({
      createdBy: req.user.id,
    })
      .select("-correctAnswer")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      questions,
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

export const getQuestionById = async (req, res) => {
  try {
    const question = await Question.findOne({
      _id: req.params.id,
      createdBy: req.user.id,
    }).select("-correctAnswer");

    if (!question) {
      return res.status(404).json({
        message: "Question not found",
      });
    }

    return res.status(200).json({
      question,
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

export const updateQuestion = async (req, res) => {
  try {
    const {
      question,
      questionType,
      options,
      correctAnswer,
    } = req.body;

    const existingQuestion = await Question.findOne({
      _id: req.params.id,
      createdBy: req.user.id,
    });

    if (!existingQuestion) {
      return res.status(404).json({
        message: "Question not found",
      });
    }

    const type = questionType || existingQuestion.questionType;

    if (!["mcq", "text"].includes(type)) {
      return res.status(400).json({
        message: "Invalid question type",
      });
    }

    const updatedOptions =
      options !== undefined
        ? options
        : type === "mcq"
          ? existingQuestion.options
          : [];

    const updatedAnswer =
      correctAnswer !== undefined
        ? correctAnswer
        : existingQuestion.correctAnswer;

    if (type === "mcq") {
      if (!Array.isArray(updatedOptions) || updatedOptions.length < 2) {
        return res.status(400).json({
          message: "MCQ must have at least 2 options",
        });
      }

      if (!updatedOptions.includes(updatedAnswer)) {
        return res.status(400).json({
          message: "Correct answer must match one of the options",
        });
      }
    }

    existingQuestion.question = question ?? existingQuestion.question;
    existingQuestion.questionType = type;
    existingQuestion.options = type === "mcq" ? updatedOptions : [];
    existingQuestion.correctAnswer =
      type === "mcq" ? updatedAnswer : undefined;

    await existingQuestion.save();

    return res.status(200).json({
      message: "Question updated successfully",
      question: existingQuestion,
    });

  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

export const deleteQuestion = async (req, res) => {
  try {
    const question = await Question.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user.id,
    });

    if (!question) {
      return res.status(404).json({
        message: "Question not found",
      });
    }

    return res.status(200).json({
      message: "Question deleted successfully",
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

export const getQuestionsByTask = async (req, res) => {
  try {
    const { taskId } = req.params;

    const task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    const isOwner = task.user.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "You are not authorized to view these questions",
      });
    }

    const questions = await Question.find({
      task: taskId,
    })
      .select("-correctAnswer")
      .populate("createdBy", "name email role")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      questions,
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};
