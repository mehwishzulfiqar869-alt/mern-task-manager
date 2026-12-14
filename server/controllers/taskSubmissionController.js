
import mongoose from "mongoose";
import Task from "../models/task.js";
import Question from "../models/Question.js";
import TaskSubmission from "../models/TaskSubmission.js";

export const submitTaskAnswers = async (req, res) => {
  try {
    const { taskId, answers } = req.body;
    if (!mongoose.isValidObjectId(taskId)) {
      return res.status(400).json({
        message: "Invalid task ID.",
      });
    }

    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({
        message: "Please provide answers.",
      });
    }


    const task = await Task.findOne({
      _id: taskId,
      user: req.user.id,
    });

    if (!task) {
      return res.status(404).json({
        message: "Task not found or not assigned to you.",
      });
    }

    if (task.approvalStatus !== "approved") {
      return res.status(400).json({
        message: "This task is not approved for submission.",
      });
    }

    const questions = await Question.find({
      task: taskId,
    });

    if (questions.length === 0) {
      return res.status(400).json({
        message: "No questions found for this task.",
      });
    }

    if (answers.length !== questions.length) {
      return res.status(400).json({
        message: "Please answer all questions.",
      });
    }

    const submittedQuestionIds = answers.map(
      (item) => String(item.questionId)
    );

    if (new Set(submittedQuestionIds).size !== answers.length) {
      return res.status(400).json({
        message: "Duplicate question answers are not allowed.",
      });
    }

    const answerMap = new Map(
      answers.map((item) => [
        String(item.questionId),
        item.answer,
      ])
    );

    const processedAnswers = [];

    for (const question of questions) {
      const questionId = String(question._id);

      if (!answerMap.has(questionId)) {
        return res.status(400).json({
          message: "An answer is missing for a question.",
        });
      }

      const submittedAnswer = answerMap.get(questionId);

      if (
        typeof submittedAnswer !== "string" ||
        !submittedAnswer.trim()
      ) {
        return res.status(400).json({
          message: "All answers must be provided.",
        });
      }

      if (
        typeof question.weightage !== "number" ||
        question.weightage <= 0
      ) {
        return res.status(400).json({
          message: "This task contains a question without valid weightage.",
        });
      }

      const answer = submittedAnswer.trim();

      if (question.questionType === "mcq") {
        if (!question.options.includes(answer)) {
          return res.status(400).json({
            message: "Invalid option selected.",
          });
        }
        const isCorrect = answer === question.correctAnswer;

        processedAnswers.push({
          question: question._id,
          answer,
          maxMarks: question.weightage,
          marksObtained: isCorrect ? question.weightage : 0,
          isCorrect,
          evaluationStatus: "auto-graded",
        });
      } else {
        processedAnswers.push({
          question: question._id,
          answer,
          maxMarks: question.weightage,
          marksObtained: null,
          isCorrect: null,
          evaluationStatus: "pending",
        });
      }
    }

    const totalMarks = processedAnswers.reduce(
      (total, item) => total + item.maxMarks,
      0
    );
    const totalMarksObtained = processedAnswers.reduce(
      (total, item) => total + (item.marksObtained ?? 0),
      0
    );

    const allEvaluated = processedAnswers.every(
      (item) => item.evaluationStatus !== "pending"
    );

    const submission = await TaskSubmission.create({
      task: task._id,
      user: req.user.id,
      answers: processedAnswers,
      totalMarks,
      totalMarksObtained,
      status: allEvaluated ? "evaluated" : "pending",
    });

    return res.status(201).json({
      message: "Task answer submitted successfully.",
      submission,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already submitted answers for this task.",
      });
    }

    console.error("Submit task answers error:", error);

    return res.status(500).json({
      message: "Failed to submit task answer.",
    });
  }
};

export const evaluateTextAnswer = async (req, res) => {
  try {
    const { submissionId, answerId, marksObtained } = req.body;

    if (
      !mongoose.isValidObjectId(submissionId) ||
      !mongoose.isValidObjectId(answerId)
    ) {
      return res.status(400).json({
        message: "Invalid submission or answer ID.",
      });
    }

    if (
      marksObtained === undefined ||
      typeof marksObtained !== "number" ||
      !Number.isFinite(marksObtained)
    ) {
      return res.status(400).json({
        message: "Please provide valid marks.",
      });
    }

    const submission = await TaskSubmission.findById(submissionId);

    if (!submission) {
      return res.status(404).json({
        message: "Submission not found.",
      });
    }

    const submittedAnswer = submission.answers.id(answerId);

    if (!submittedAnswer) {
      return res.status(404).json({
        message: "Answer not found.",
      });
    }

    if (submittedAnswer.evaluationStatus !== "pending") {
      return res.status(400).json({
        message: "This answer has already been evaluated or is not pending.",
      });
    }

    const question = await Question.findById(
      submittedAnswer.question
    );

    if (!question || question.questionType !== "text") {
      return res.status(400).json({
        message: "Only text answers can be evaluated manually.",
      });
    }

    if (
      marksObtained < 0 ||
      marksObtained > submittedAnswer.maxMarks
    ) {
      return res.status(400).json({
        message: `Marks must be between 0 and ${submittedAnswer.maxMarks}.`,
      });
    }

    submittedAnswer.marksObtained = marksObtained;
    submittedAnswer.evaluationStatus = "evaluated";
    submittedAnswer.evaluatedBy = req.user.id;
    submittedAnswer.evaluatedAt = new Date();

    submission.totalMarksObtained = submission.answers.reduce(
      (total, answer) => total + (answer.marksObtained ?? 0),
      0
    );
    const allEvaluated = submission.answers.every(
      (answer) => answer.evaluationStatus !== "pending"
    );

    submission.status = allEvaluated ? "evaluated" : "pending";

    await submission.save();

    return res.status(200).json({
      message: "Answer evaluated successfully.",
      submission,
    });
  } catch (error) {
    console.error("Evaluate answer error:", error);

    return res.status(500).json({
      message: "Failed to evaluate answer.",
    });
  }
};

export const getTaskSubmissions = async (req, res) => {
  try {
    const { taskId } = req.params;

    if (!mongoose.isValidObjectId(taskId)) {
      return res.status(400).json({
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).json({
        message: "Task not found.",
      });
    }

    if (
      req.user.role !== "admin" &&
      task.user.toString() !== req.user.id
    ) {
      return res.status(403).json({
        message: "You are not authorized to view this task's submissions.",
      });
    }

 
    const filter = { task: taskId };

    if (req.user.role !== "admin") {
      filter.user = req.user.id;
    }

    const submissions = await TaskSubmission.find(filter)
      .populate("user", "name email")
      .populate(
        "answers.question",
        "question questionType options correctAnswer weightage"
      )
      .populate("answers.evaluatedBy", "name email")
      .sort({ submittedAt: -1 });

    return res.status(200).json({
      message: "Submissions retrieved successfully.",
      submissions,
    });
  } catch (error) {
    console.error("Get task submissions error:", error);

    return res.status(500).json({
      message: "Failed to retrieve submissions.",
    });
  }
};

export const getQuestionsByTask = async (req, res) => {
  try {
    const { taskId } = req.params;

    console.log("QUESTION REQUEST - Task ID:", taskId);
    console.log("QUESTION REQUEST - User ID:", req.user.id);
    console.log("QUESTION REQUEST - Role:", req.user.role);

    if (!mongoose.isValidObjectId(taskId)) {
      return res.status(400).json({
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findById(taskId);

    console.log("QUESTION REQUEST - Task found:", !!task);

    if (!task) {
      return res.status(404).json({
        message: "Task not found.",
      });
    }

    console.log("QUESTION REQUEST - Assigned user:", task.user.toString());

    if (
      req.user.role !== "admin" &&
      task.user.toString() !== req.user.id
    ) {
      return res.status(403).json({
        message: "You are not authorized to view these questions.",
      });
    }

    const questions = await Question.find({ task: taskId })
      .select("question questionType options weightage task")
      .sort({ createdAt: 1 });

    console.log("QUESTION REQUEST - Questions found:", questions.length);
    console.log(
      "QUESTION REQUEST - Questions:",
      questions.map((q) => q.question)
    );

    return res.status(200).json({
      message: "Questions retrieved successfully.",
      questions,
    });
  } catch (error) {
    console.error("Get task questions error:", error);

    return res.status(500).json({
      message: "Failed to retrieve questions.",
    });
  }
};
