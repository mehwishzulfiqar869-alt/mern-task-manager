
import Assessment from "../models/Assessment.js";
import AssessmentAttempt, {
  AssessmentAnswer,
} from "../models/AssessmentAttempt.js";
import AssessmentQuestion from "../models/AssessmentQuestion.js";
import fs from "fs/promises";
import path from "path";
import { uploadFolder } from "../middleware/uploadMiddleware.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js"; 

const removeFile = async (filename) => {
  if (filename) await fs.unlink(path.join(uploadFolder, path.basename(filename))).catch(() => {});
};

export const uploadAttemptSubmission = async (req, res) => {
  try {
    const attempt = await AssessmentAttempt.findOne({ _id: req.params.attemptId, user: req.user.id });
    if (!attempt) {
      await removeFile(req.file?.filename);
      return res.status(404).json({ message: "Attempt not found." });
    }
    if (!req.file) return res.status(400).json({ message: "Choose a completed PDF or DOCX file." });
    if (attempt.status !== "in-progress" || hasExpired(attempt)) {
      await removeFile(req.file.filename);
      return res.status(400).json({ message: "The deadline has passed or this attempt is already submitted." });
    }
    const previousFilename = attempt.submissionFile?.filename;
    attempt.submissionFile = {
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
      uploadedAt: new Date(),
    };
    await attempt.save();
    await removeFile(previousFilename);
    return res.json({ submissionFile: { originalName: req.file.originalname, size: req.file.size, uploadedAt: attempt.submissionFile.uploadedAt } });
  } catch (error) {
    await removeFile(req.file?.filename);
    return res.status(400).json({ message: error.message });
  }
};

export const downloadAttemptSubmission = async (req, res) => {
  try {
    const attempt = await AssessmentAttempt.findById(req.params.attemptId);
    if (!attempt) return res.status(404).json({ message: "Attempt not found." });
    const isAdmin = req.user.role === "admin";
    if (!isAdmin && attempt.user.toString() !== req.user.id) return res.status(404).json({ message: "Submission not found." });
    const file = attempt.submissionFile;
    if (!file?.filename) return res.status(404).json({ message: "No submission file has been uploaded." });
    return res.download(path.join(uploadFolder, path.basename(file.filename)), file.originalName);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const publicAttempt = async (attempt) => {
  const answers = await AssessmentAnswer.find({
    attempt: attempt._id,
  }).select("question answer");

  return {
    _id: attempt._id,
    assessment: attempt.assessment,
    answers,
    status: attempt.status,
    startedAt: attempt.startedAt,
    deadlineAt: attempt.deadlineAt,
    totalMarks: attempt.totalMarks,
    totalMarksObtained: attempt.totalMarksObtained,
    submittedAt: attempt.submittedAt,
    feedback: attempt.feedback,
    submissionFile: attempt.submissionFile?.filename ? { originalName: attempt.submissionFile.originalName, uploadedAt: attempt.submissionFile.uploadedAt } : null,
  };
};

const hasExpired = (attempt) =>
  Date.now() >= new Date(attempt.deadlineAt).getTime();


const notifyAdmins = async (attempt, io) => {
  try {
    const [student, admins] = await Promise.all([
      User.findById(attempt.user).select("name"),
      User.find({ role: "admin" }).select("_id"),
    ]);

    if (!student || !admins.length) return;

    const assessmentTitle = attempt.assessment.title;

    const notifications = await Notification.insertMany(
      admins.map((admin) => ({
        recipient: admin._id,
        sender: attempt.user,
        type: "assessment-submitted",
        title: "New Assessment Submission",
        message: `${student.name} submitted "${assessmentTitle}".`,
        relatedAssessment: attempt.assessment._id,
        relatedAttempt: attempt._id,
      }))
    );

    io.to("admins").emit("newNotification", {
      type: "assessment-submitted",
    });

    console.log(
      `${notifications.length} admin notification(s) created.`
    );
  } catch (error) {
    console.error("Notification creation failed:", error.message);
  }
};


const finalize = async (attempt, questions, expired = false) => {
  const answers = await AssessmentAnswer.find({
    attempt: attempt._id,
  });

  let score = 0;
  let hasText = false;

  for (const question of questions) {
    const answer = answers.find(
      (item) =>
        item.question.toString() === question._id.toString()
    );

    if (question.questionType === "mcq") {
      const correct =
        Boolean(answer?.answer) &&
        answer.answer === question.correctAnswer;

      if (answer) {
        answer.isCorrect = correct;
        answer.marksObtained = correct
          ? question.weightage
          : 0;
        answer.evaluationStatus = "auto-graded";

        await answer.save();
      }

      if (correct) {
        score += question.weightage;
      }
    } else {
      hasText = true;

      if (answer) {
        answer.evaluationStatus = "pending";
        await answer.save();
      }
    }
  }

  attempt.totalMarksObtained = score;

  attempt.status = expired
    ? "expired"
    : hasText || Boolean(attempt.submissionFile?.filename)
      ? "pending"
      : "submitted";

  attempt.submittedAt = new Date();

  await attempt.save();
};



export const listPublishedAssessments = async (req, res) => {
  try {
    const assessments = await Assessment.find({
      status: "published",
      $or: [
        { assignmentType: "all" },
        { assignmentType: { $exists: false } },
        {
          assignmentType: "selected",
          assignedUsers: req.user.id,
        },
      ],
    })
      .select(
        "title instructions duration maxAttempts totalMarks assessmentFile.originalName createdAt"
      )
      .sort({ createdAt: -1 });

    return res.json({ assessments });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};




export const startAssessmentAttempt = async (req, res) => {
  try {
    const assessment = await Assessment.findOne({
      _id: req.params.assessmentId,
      status: "published",
      $or: [
        { assignmentType: "all" },
        { assignmentType: { $exists: false } },
        {
          assignmentType: "selected",
          assignedUsers: req.user.id,
        },
      ],
    });

    if (!assessment) {
      return res.status(404).json({
        message: "Assessment not found or you are not assigned to it.",
      });
    }

    const previous = await AssessmentAttempt.find({
      assessment: assessment._id,
      user: req.user.id,
    }).sort({ attemptNumber: -1 });

    const active = previous.find(
      (attempt) => attempt.status === "in-progress"
    );

    if (active) {
      if (hasExpired(active)) {
        const questions = await AssessmentQuestion.find({
          assessment: assessment._id,
        }).sort({ order: 1 });

        await finalize(active, questions, true);

        await active.populate("assessment");

        await notifyAdmins(active, req.app.get("io"));

      } else {
        return res.json({attempt: await publicAttempt(active),resumed: true, });
      }
    }

    if (previous.length >= assessment.maxAttempts) {
      return res.status(400).json({
        message: "You have used all allowed attempts.",
      });
    }

    const questions = await AssessmentQuestion.find({
      assessment: assessment._id,
    }).sort({ order: 1 });

    if (!questions.length && !assessment.assessmentFile?.filename) {
      return res.status(400).json({
        message: "This assessment has no questions.",
      });
    }

    const startedAt = new Date();

    const deadlineAt = new Date(
      startedAt.getTime() + assessment.duration * 60_000
    );

    const attempt = await AssessmentAttempt.create({
      assessment: assessment._id,
      user: req.user.id,
      attemptNumber: previous.length + 1,
      totalMarks: assessment.totalMarks,
      startedAt,
      deadlineAt,
    });

    if (questions.length) {
      await AssessmentAnswer.insertMany(
        questions.map((question) => ({
          attempt: attempt._id,
          question: question._id,
          maxMarks: question.weightage,
          answer: "",
        }))
      );
    }

    return res.status(201).json({
      attempt: await publicAttempt(attempt),
      resumed: false,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};


export const getAttemptQuestions = async (req, res) => {
  try {
    const attempt = await AssessmentAttempt.findOne({
      _id: req.params.attemptId,
      user: req.user.id,
    }).populate("assessment");

    if (!attempt) {
      return res.status(404).json({
        message: "Attempt not found.",
      });
    }

    const questions = await AssessmentQuestion.find({
      assessment: attempt.assessment._id,
    })
      .select("question questionType options weightage order")
      .sort({ order: 1 });

    return res.json({
      attempt: await publicAttempt(attempt),

      assessment: {
        _id: attempt.assessment._id,
        title: attempt.assessment.title,
        instructions: attempt.assessment.instructions,
        duration: attempt.assessment.duration,
        fileName: attempt.assessment.assessmentFile?.originalName || "",
      },

      questions,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};


// USER: Save answer (autosave)
export const saveAttemptAnswer = async (req, res) => {
  try {
    const attempt = await AssessmentAttempt.findOne({
      _id: req.params.attemptId,
      user: req.user.id,
    }).populate("assessment");

    if (!attempt) {
      return res.status(404).json({
        message: "Attempt not found.",
      });
    }

    if (attempt.status !== "in-progress") {
      return res.status(400).json({
        message: "This attempt is already submitted.",
      });
    }

    const questions = await AssessmentQuestion.find({
      assessment: attempt.assessment._id,
    }).sort({ order: 1 });

   if (hasExpired(attempt)) {
  await finalize(attempt, questions, true);

  await notifyAdmins(attempt, req.app.get("io"));

  return res.status(400).json({
    message: "Time is up. Your answers have been submitted.",
  });
}
    const question = questions.find(
      (item) => item._id.toString() === req.body.questionId
    );

    if (!question) {
      return res.status(404).json({
        message: "Question not found.",
      });
    }

    const cleanAnswer = String(
      req.body.answer ?? ""
    ).trim();

    if (
      question.questionType === "mcq" &&
      cleanAnswer &&
      !question.options.includes(cleanAnswer)
    ) {
      return res.status(400).json({
        message: "Choose one of the listed options.",
      });
    }

    const savedAnswer = await AssessmentAnswer.findOne({
      attempt: attempt._id,
      question: question._id,
    });

    if (!savedAnswer) {
      return res.status(404).json({
        message: "Answer not found.",
      });
    }

    savedAnswer.answer = cleanAnswer;

    await savedAnswer.save();

    return res.json({
      saved: true,
      savedAt: new Date(),
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};


export const submitAssessmentAttempt = async (req, res) => {
  try {
    const attempt = await AssessmentAttempt.findOne({
      _id: req.params.attemptId,
      user: req.user.id,
    }).populate("assessment");

    if (!attempt) {
      return res.status(404).json({
        message: "Attempt not found.",
      });
    }

    if (attempt.status === "in-progress") {
      const questions = await AssessmentQuestion.find({
        assessment: attempt.assessment._id,
      }).sort({ order: 1 });

      if (hasExpired(attempt)) {
        await finalize(attempt, questions, true);

        await notifyAdmins(
          attempt,
          req.app.get("io")
        );

        return res.status(400).json({
          message: "The deadline has passed. This attempt can no longer be submitted.",
        });
      }

      if (
        attempt.assessment.assessmentFile?.filename &&
        !attempt.submissionFile?.filename
      ) {
        return res.status(400).json({
          message: "Upload your completed assessment file before submitting.",
        });
      }

      await finalize(attempt, questions, false);

      await notifyAdmins(
        attempt,
        req.app.get("io")
      );
    }

    return res.json({
      attempt: await publicAttempt(attempt),
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};


// USER: Get my assessment attempts
export const getMyAssessmentAttempts = async (req, res) => {
  try {
    const attempts = await AssessmentAttempt.find({
      user: req.user.id,
    })
      .populate("assessment", "title totalMarks duration")
      .sort({ createdAt: -1 });

    return res.json({
      attempts: attempts.map((attempt) => ({
        _id: attempt._id,
        assessment: attempt.assessment,
        status: attempt.status,
        totalMarks: attempt.totalMarks,
        totalMarksObtained: attempt.totalMarksObtained,
        startedAt: attempt.startedAt,
        deadlineAt: attempt.deadlineAt,
        submittedAt: attempt.submittedAt,
        submissionFile: attempt.submissionFile?.filename ? { originalName: attempt.submissionFile.originalName, size: attempt.submissionFile.size, uploadedAt: attempt.submissionFile.uploadedAt } : null,
        feedback: attempt.feedback,
      })),
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};


// ADMIN: Get attempts waiting for manual evaluation
export const getAttemptsForEvaluation = async (req, res) => {
  try {
    // Find attempts that have answers waiting for evaluation
    const pendingAnswerAttemptIds =
      await AssessmentAnswer.distinct("attempt", {
        evaluationStatus: "pending",
      });

    const attempts = await AssessmentAttempt.find({
      $or: [
        { status: "pending" },
        { status: "submitted", "submissionFile.filename": { $exists: true, $ne: "" } },
        {
          status: "expired",
          _id: { $in: pendingAnswerAttemptIds },
        },
      ],
    })
      .populate("user", "name email")
      .populate("assessment", "title totalMarks")
      .sort({ submittedAt: -1 });

    return res.status(200).json({ attempts });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};


// ADMIN: Evaluate text answers
export const evaluateAssessmentAttempt = async (req, res) => {
  try {
    const { evaluations, marksObtained, feedback } = req.body;

    if (marksObtained !== undefined) {
      const attempt = await AssessmentAttempt.findById(req.params.attemptId);
      if (!attempt) return res.status(404).json({ message: "Assessment attempt not found." });
      if (!["pending", "expired", "submitted"].includes(attempt.status)) return res.status(400).json({ message: "Submit the attempt before evaluating it." });
      const marks = Number(marksObtained);
      if (!Number.isFinite(marks) || marks < 0 || marks > attempt.totalMarks) return res.status(400).json({ message: `Marks must be between 0 and ${attempt.totalMarks}.` });
      attempt.totalMarksObtained = marks;
      attempt.feedback = String(feedback ?? "").trim();
      attempt.status = "evaluated";
      attempt.evaluatedBy = req.user.id;
      attempt.evaluatedAt = new Date();
      await attempt.save();
      return res.json({ message: "Assessment evaluated successfully.", attempt });
    }

    if (!Array.isArray(evaluations) || evaluations.length === 0) {
      return res.status(400).json({
        message: "Please provide marks for at least one answer.",
      });
    }

    const attempt = await AssessmentAttempt.findById(
      req.params.attemptId
    );

    if (!attempt) {
      return res.status(404).json({
        message: "Assessment attempt not found.",
      });
    }

    if (!["pending", "expired"].includes(attempt.status)) {
      return res.status(400).json({
        message: "This attempt is not waiting for evaluation.",
      });
    }

    const questions = await AssessmentQuestion.find({
      assessment: attempt.assessment,
    });

    const answers = await AssessmentAnswer.find({
      attempt: attempt._id,
    });

    const questionMap = new Map(
      questions.map((question) => [
        question._id.toString(),
        question,
      ])
    );

    const evaluatedIds = new Set();

    for (const item of evaluations) {
      const { questionId, marksObtained } = item;

      if (evaluatedIds.has(questionId)) {
        return res.status(400).json({
          message: "A question cannot be evaluated twice in one request.",
        });
      }

      evaluatedIds.add(questionId);

      const question = questionMap.get(questionId);

      if (!question) {
        return res.status(404).json({
          message: "Question not found in this assessment.",
        });
      }

      if (question.questionType !== "text") {
        return res.status(400).json({
          message: "Only text questions can be manually evaluated.",
        });
      }

      const answer = answers.find(
        (item) => item.question.toString() === questionId
      );

      if (!answer) {
        return res.status(404).json({
          message: "Student answer not found.",
        });
      }

      const marks = Number(marksObtained);

      if (
        !Number.isFinite(marks) ||
        marks < 0 ||
        marks > question.weightage
      ) {
        return res.status(400).json({
          message: `Marks must be between 0 and ${question.weightage}.`,
        });
      }

      answer.marksObtained = marks;
      answer.evaluationStatus = "evaluated";
      answer.evaluatedBy = req.user.id;
      answer.evaluatedAt = new Date();

      await answer.save();
    }

    const textQuestions = questions.filter(
      (question) => question.questionType === "text"
    );

    const allTextEvaluated = textQuestions.every((question) => {
      const answer = answers.find(
        (item) =>
          item.question.toString() === question._id.toString()
      );

      return answer?.evaluationStatus === "evaluated";
    });

    attempt.totalMarksObtained = answers.reduce(
      (total, answer) =>
        total + (answer.marksObtained ?? 0),
      0
    );

    attempt.status = allTextEvaluated
      ? "evaluated"
      : "pending";

    await attempt.save();

    return res.status(200).json({
      message: allTextEvaluated
        ? "Assessment evaluation completed successfully."
        : "Marks saved. Some text answers are still awaiting evaluation.",
      attempt,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};


// ADMIN: Get one attempt for evaluation
export const getAttemptForEvaluation = async (req, res) => {
  try {
    const attempt = await AssessmentAttempt.findById(
      req.params.attemptId
    )
      .populate("user", "name email")
      .populate("assessment", "title totalMarks");

    if (!attempt) {
      return res.status(404).json({
        message: "Assessment attempt not found.",
      });
    }

    const questions = await AssessmentQuestion.find({
      assessment: attempt.assessment._id,
    }).sort({ order: 1 });

    const answers = await AssessmentAnswer.find({
      attempt: attempt._id,
    });

    const review = questions.map((question) => {
      const answer = answers.find(
        (item) =>
          item.question.toString() === question._id.toString()
      );

      return {
        questionId: question._id,
        question: question.question,
        questionType: question.questionType,
        options: question.options,
        correctAnswer: question.correctAnswer,
        weightage: question.weightage,
        studentAnswer: answer?.answer ?? "",
        marksObtained: answer?.marksObtained ?? null,
        evaluationStatus: answer?.evaluationStatus ?? "pending",
        evaluatedAt: answer?.evaluatedAt ?? null,
      };
    });

    return res.status(200).json({
      attempt: {
        _id: attempt._id,
        user: attempt.user,
        assessment: attempt.assessment,
        status: attempt.status,
        totalMarks: attempt.totalMarks,
        totalMarksObtained: attempt.totalMarksObtained,
        startedAt: attempt.startedAt,
        deadlineAt: attempt.deadlineAt,
        submittedAt: attempt.submittedAt,
        submissionFile: attempt.submissionFile?.filename ? { originalName: attempt.submissionFile.originalName, size: attempt.submissionFile.size, uploadedAt: attempt.submissionFile.uploadedAt } : null,
        feedback: attempt.feedback,
      },
      questions: review,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};
