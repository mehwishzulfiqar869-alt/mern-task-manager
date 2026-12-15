import Assessment from "../models/Assessment.js";
import AssessmentQuestion from "../models/AssessmentQuestion.js";

export const addAssessmentQuestion = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    const {
      question,
      questionType,
      options,
      correctAnswer,
      weightage,
    } = req.body;

    const assessment = await Assessment.findById(assessmentId);

    if (!assessment) {
      return res.status(404).json({
        message: "Assessment not found",
      });
    }
    if (assessment.status !== "draft") {
      return res.status(400).json({ message: "Questions can only be changed while the assessment is a draft." });
    }

    const questionCount = await AssessmentQuestion.countDocuments({
      assessment: assessmentId,
    });

    const order = questionCount + 1;

    const newQuestion = await AssessmentQuestion.create({
      assessment: assessmentId,
      question,
      questionType,
      options: questionType === "mcq" ? options : [],
      correctAnswer: questionType === "mcq" ? correctAnswer : undefined,
      weightage,
      order,
    });

    assessment.totalMarks += Number(weightage);
    await assessment.save();

    return res.status(201).json({
      message: "Question added successfully",
      question: newQuestion,
      totalMarks: assessment.totalMarks,
    });

  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

export const getAssessmentQuestions = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.assessmentId);
    if (!assessment) return res.status(404).json({ message: "Assessment not found" });
    const questions = await AssessmentQuestion.find({ assessment: assessment._id }).sort({ order: 1 });
    res.json({ questions });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateAssessmentQuestion = async (req, res) => {
  try {
    const question = await AssessmentQuestion.findOne({ _id: req.params.questionId, assessment: req.params.assessmentId });
    if (!question) return res.status(404).json({ message: "Question not found" });
    const assessment = await Assessment.findById(req.params.assessmentId);
    if (assessment.status !== "draft") return res.status(400).json({ message: "Questions can only be changed while the assessment is a draft." });
    const { question: text, questionType, options, correctAnswer, weightage } = req.body;
    question.question = text;
    question.questionType = questionType;
    question.options = questionType === "mcq" ? options : [];
    question.correctAnswer = questionType === "mcq" ? correctAnswer : undefined;
    question.weightage = weightage;
    await question.save();
    assessment.totalMarks = await AssessmentQuestion.aggregate([
      { $match: { assessment: assessment._id } },
      { $group: { _id: null, total: { $sum: "$weightage" } } },
    ]).then((rows) => rows[0]?.total || 0);
    await assessment.save();
    res.json({ question, totalMarks: assessment.totalMarks });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteAssessmentQuestion = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.assessmentId);
    if (!assessment) return res.status(404).json({ message: "Assessment not found" });
    if (assessment.status !== "draft") return res.status(400).json({ message: "Questions can only be changed while the assessment is a draft." });
    const question = await AssessmentQuestion.findOneAndDelete({ _id: req.params.questionId, assessment: assessment._id });
    if (!question) return res.status(404).json({ message: "Question not found" });
    const remaining = await AssessmentQuestion.find({ assessment: assessment._id }).sort({ order: 1 });
    await Promise.all(remaining.map((item, index) => AssessmentQuestion.updateOne({ _id: item._id }, { order: index + 1 })));
    assessment.totalMarks = remaining.reduce((sum, item) => sum + item.weightage, 0);
    await assessment.save();
    res.json({ message: "Question deleted", totalMarks: assessment.totalMarks });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
