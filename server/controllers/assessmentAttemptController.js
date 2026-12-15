import Assessment from "../models/Assessment.js";
import AssessmentAttempt from "../models/AssessmentAttempt.js";
import AssessmentQuestion from "../models/AssessmentQuestion.js";

const publicAttempt = (attempt) => ({
  _id: attempt._id,
  assessment: attempt.assessment,
  answers: attempt.answers.map(({ question, answer }) => ({ question, answer })),
  status: attempt.status,
  startedAt: attempt.startedAt,
  totalMarks: attempt.totalMarks,
  totalMarksObtained: attempt.totalMarksObtained,
  submittedAt: attempt.submittedAt,
});

const hasExpired = (attempt, assessment) =>
  Date.now() >= new Date(attempt.startedAt).getTime() + assessment.duration * 60_000;

const finalize = async (attempt, questions, expired = false) => {
  let score = 0;
  let hasText = false;
  for (const question of questions) {
    const answer = attempt.answers.find((item) => item.question.toString() === question._id.toString());
    if (question.questionType === "mcq") {
      const correct = Boolean(answer?.answer) && answer.answer === question.correctAnswer;
      if (answer) {
        answer.isCorrect = correct;
        answer.marksObtained = correct ? question.weightage : 0;
        answer.evaluationStatus = "auto-graded";
      }
      if (correct) score += question.weightage;
    } else {
      hasText = true;
      if (answer) answer.evaluationStatus = "pending";
    }
  }
  attempt.totalMarksObtained = score;
  attempt.status = expired ? "expired" : hasText ? "pending" : "submitted";
  attempt.submittedAt = new Date();
  await attempt.save();
};

export const listPublishedAssessments = async (_req, res) => {
  try {
    const assessments = await Assessment.find({ status: "published" })
      .select("title instructions duration maxAttempts totalMarks createdAt")
      .sort({ createdAt: -1 });
    res.json({ assessments });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

export const startAssessmentAttempt = async (req, res) => {
  try {
    const assessment = await Assessment.findOne({ _id: req.params.assessmentId, status: "published" });
    if (!assessment) return res.status(404).json({ message: "Published assessment not found." });
    const previous = await AssessmentAttempt.find({ assessment: assessment._id, user: req.user.id }).sort({ attemptNumber: -1 });
    const active = previous.find((attempt) => attempt.status === "in-progress");
    if (active) {
      if (hasExpired(active, assessment)) {
        const questions = await AssessmentQuestion.find({ assessment: assessment._id }).sort({ order: 1 });
        await finalize(active, questions, true);
      } else {
        return res.json({ attempt: publicAttempt(active), resumed: true });
      }
    }
    if (previous.length >= assessment.maxAttempts) return res.status(400).json({ message: "You have used all allowed attempts." });
    const questions = await AssessmentQuestion.find({ assessment: assessment._id }).sort({ order: 1 });
    if (!questions.length) return res.status(400).json({ message: "This assessment has no questions." });
    const attempt = await AssessmentAttempt.create({
      assessment: assessment._id,
      user: req.user.id,
      attemptNumber: previous.length + 1,
      totalMarks: assessment.totalMarks,
      answers: questions.map((question) => ({ question: question._id, maxMarks: question.weightage, answer: "" })),
    });
    res.status(201).json({ attempt: publicAttempt(attempt), resumed: false });
  } catch (error) { res.status(400).json({ message: error.message }); }
};

export const getAttemptQuestions = async (req, res) => {
  try {
    const attempt = await AssessmentAttempt.findOne({ _id: req.params.attemptId, user: req.user.id }).populate("assessment");
    if (!attempt) return res.status(404).json({ message: "Attempt not found." });
    const questions = await AssessmentQuestion.find({ assessment: attempt.assessment._id })
      .select("question questionType options weightage order")
      .sort({ order: 1 });
    res.json({ attempt: publicAttempt(attempt), assessment: {
      _id: attempt.assessment._id, title: attempt.assessment.title, instructions: attempt.assessment.instructions,
      duration: attempt.assessment.duration,
    }, questions });
  } catch (error) { res.status(400).json({ message: error.message }); }
};

export const saveAttemptAnswer = async (req, res) => {
  try {
    const attempt = await AssessmentAttempt.findOne({ _id: req.params.attemptId, user: req.user.id }).populate("assessment");
    if (!attempt) return res.status(404).json({ message: "Attempt not found." });
    if (attempt.status !== "in-progress") return res.status(400).json({ message: "This attempt is already submitted." });
    const questions = await AssessmentQuestion.find({ assessment: attempt.assessment._id }).sort({ order: 1 });
    if (hasExpired(attempt, attempt.assessment)) {
      await finalize(attempt, questions, true);
      return res.status(400).json({ message: "Time is up. Your answers have been submitted." });
    }
    const question = questions.find((item) => item._id.toString() === req.body.questionId);
    if (!question) return res.status(404).json({ message: "Question not found." });
    const cleanAnswer = String(req.body.answer ?? "").trim();
    if (question.questionType === "mcq" && cleanAnswer && !question.options.includes(cleanAnswer)) {
      return res.status(400).json({ message: "Choose one of the listed options." });
    }
    const savedAnswer = attempt.answers.find((item) => item.question.toString() === question._id.toString());
    if (!savedAnswer) return res.status(404).json({ message: "Answer slot not found." });
    savedAnswer.answer = cleanAnswer;
    await attempt.save();
    res.json({ saved: true, savedAt: new Date() });
  } catch (error) { res.status(400).json({ message: error.message }); }
};

export const submitAssessmentAttempt = async (req, res) => {
  try {
    const attempt = await AssessmentAttempt.findOne({ _id: req.params.attemptId, user: req.user.id }).populate("assessment");
    if (!attempt) return res.status(404).json({ message: "Attempt not found." });
    if (attempt.status === "in-progress") {
      const questions = await AssessmentQuestion.find({ assessment: attempt.assessment._id }).sort({ order: 1 });
      await finalize(attempt, questions, hasExpired(attempt, attempt.assessment));
    }
    res.json({ attempt: publicAttempt(attempt) });
  } catch (error) { res.status(400).json({ message: error.message }); }
};

export const getMyAssessmentAttempts = async (req, res) => {
  try {
    const attempts = await AssessmentAttempt.find({ user: req.user.id })
      .populate("assessment", "title totalMarks duration")
      .sort({ createdAt: -1 });
    res.json({ attempts: attempts.map((attempt) => ({
      _id: attempt._id, assessment: attempt.assessment, status: attempt.status,
      totalMarks: attempt.totalMarks, totalMarksObtained: attempt.totalMarksObtained,
      startedAt: attempt.startedAt, submittedAt: attempt.submittedAt,
    })) });
  } catch (error) { res.status(500).json({ message: error.message }); }
};
