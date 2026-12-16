import Assessment from "../models/Assessment.js";
import AssessmentQuestion from "../models/AssessmentQuestion.js";
import fs from "fs/promises";
import path from "path";
import { uploadFolder } from "../middleware/uploadMiddleware.js";

const removeFile = async (filename) => {
  if (filename) await fs.unlink(path.join(uploadFolder, path.basename(filename))).catch(() => {});
};

export const uploadAssessmentDocument = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.assessmentId);
    if (!assessment) {
      await removeFile(req.file?.filename);
      return res.status(404).json({ message: "Assessment not found." });
    }
    if (assessment.status === "published") {
      await removeFile(req.file?.filename);
      return res.status(400).json({ message: "Close the assessment before replacing its file." });
    }
    if (!req.file) return res.status(400).json({ message: "Choose a PDF or DOCX file." });
    const previousFilename = assessment.assessmentFile?.filename;
    assessment.assessmentFile = {
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
    };
    await assessment.save();
    await removeFile(previousFilename);
    return res.json({ assessment });
  } catch (error) {
    await removeFile(req.file?.filename);
    return res.status(400).json({ message: error.message });
  }
};

export const downloadAssessmentDocument = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.assessmentId);
    if (!assessment) return res.status(404).json({ message: "Assessment not found." });
    if (req.user.role !== "admin" && assessment.status !== "published") {
      return res.status(404).json({ message: "Assessment file not found." });
    }
    const filename = assessment.assessmentFile?.filename;
    if (!filename) return res.status(404).json({ message: "No assessment file has been uploaded." });
    return res.download(path.join(uploadFolder, path.basename(filename)), assessment.assessmentFile.originalName);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createAssessment = async (req, res) => {
  try {
    const {
      title,
      instructions,
      duration,
      maxAttempts,
      totalMarks,
    } = req.body;

    const assessment = await Assessment.create({
      title,
      instructions,
      duration,
      maxAttempts,
      createdBy: req.user.id,
      status: "draft",
      totalMarks: Number(totalMarks) || 0,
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
    if (status === "published" && !(assessment.assessmentFile?.filename || await AssessmentQuestion.exists({ assessment: assessment._id }))) {
      return res.status(400).json({ message: "Upload an assessment file or add at least one question before publishing." });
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
    await removeFile(assessment.assessmentFile?.filename);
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
