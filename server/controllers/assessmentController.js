import Assessment from "../models/Assessment.js";
import AssessmentQuestion from "../models/AssessmentQuestion.js";

export const createAssessment = async (req, res) => {
  try {
    const {
      title,
      instructions,
      duration,
      maxAttempts,
    } = req.body;

    const assessment = await Assessment.create({
      title,
      instructions,
      duration,
      maxAttempts,
      createdBy: req.user.id,
      status: "draft",
      totalMarks: 0,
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
    if (!assessment) return res.status(404).json({ message: "Assessment not found" });
    const { status } = req.body;
    if (!["published", "closed"].includes(status)) return res.status(400).json({ message: "Status must be published or closed." });
    if (status === "published" && !(await AssessmentQuestion.exists({ assessment: assessment._id }))) {
      return res.status(400).json({ message: "Add at least one question before publishing." });
    }
    assessment.status = status;
    await assessment.save();
    res.json({ assessment });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteAssessment = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.assessmentId);
    if (!assessment) return res.status(404).json({ message: "Assessment not found" });
    if (assessment.status !== "draft") return res.status(400).json({ message: "Only draft assessments can be deleted." });
    await AssessmentQuestion.deleteMany({ assessment: assessment._id });
    await assessment.deleteOne();
    res.json({ message: "Assessment deleted" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};


 export const getAssessments = async (req, res) => {
  try {
    const assessments = await Assessment.find()
      .populate("createdBy", "name email")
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
