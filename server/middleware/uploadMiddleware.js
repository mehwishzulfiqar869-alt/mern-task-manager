import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
export const uploadFolder = path.resolve(serverDirectory, "../uploads");
fs.mkdirSync(uploadFolder, { recursive: true });

const allowedTypes = new Set([
  "application/pdf", "image/jpeg", "image/png", "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const allowedExtensions = new Set([".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx"]);
const assessmentTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const diskStorage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadFolder),
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  });

const upload = multer({
  storage: diskStorage,
  fileFilter: (_req, file, cb) => {
    const allowed = allowedTypes.has(file.mimetype) && allowedExtensions.has(path.extname(file.originalname).toLowerCase());
    cb(allowed ? null : new Error("Only PDF, JPG, JPEG, PNG, DOC, and DOCX files are allowed."), allowed);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
});

export const uploadAttachments = upload.array("attachments", 5);

const assessmentFileUpload = multer({
  storage: diskStorage,
  fileFilter: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const valid = assessmentTypes.has(file.mimetype) && [".pdf", ".docx"].includes(extension);
    cb(valid ? null : new Error("Assessment files must be PDF or DOCX."), valid);
  },
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});

export const uploadAssessmentFile = assessmentFileUpload.single("file");

const csvUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const valid = extension === ".csv" && ["text/csv", "application/csv", "application/vnd.ms-excel", "text/plain"].includes(file.mimetype);
    cb(valid ? null : new Error("Question imports must be CSV files."), valid);
  },
  limits: { fileSize: 1024 * 1024, files: 1 },
});

export const uploadMcqCsv = csvUpload.single("file");
