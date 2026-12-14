
import mongoose from "mongoose";
import User from "../models/User.js";
import Task from "../models/task.js";
import bcrypt from "bcryptjs";
import Question from "../models/Question.js";
import { attachmentMetadata, removeUploadedFiles } from "../utils/attachments.js";

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Users fetched successfully",
      users,
    });
  } catch (error) {
    console.error("Get users error:", error.message);

    res.status(500).json({
      message: "Failed to fetch users",
    });
  }
};


//admin add user 
export const addUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Name, email, and password are required",
      });
    }
    if (name.trim().length < 2) {
      return res.status(400).json({
        message: "Name must be at least 2 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters",
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "A user with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "user",
    });

    
    res.status(201).json({
      message: "User created successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
   
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A user with this email already exists",
      });
    }

    console.error("Add user error:", error.message);

    res.status(500).json({
      message: "Failed to create user",
    });
  }
};


export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({
        message: "Role must be user or admin",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (user._id.toString() === req.user.id && role === "user") {
      return res.status(400).json({
        message: "You cannot demote yourself",
      });
    }

    if (user.role === "admin" && role === "user") {
      const adminCount = await User.countDocuments({
        role: "admin",
      });

      if (adminCount <= 1) {
        return res.status(400).json({
          message: "Cannot demote the last admin",
        });
      }
    }

    user.role = role;
    await user.save();

    res.status(200).json({
      message: `User role updated to ${role} successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Update role error:", error.message);

    res.status(500).json({
      message: "Failed to update user role",
    });
  }
};


export const getAllTasks = async (req, res) => {
  try {
    const tasks = await Task.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "All tasks fetched successfully",
      tasks,
    });
  } catch (error) {
    console.error("Get all tasks error:", error.message);

    res.status(500).json({
      message: "Failed to fetch tasks",
    });
  }
};


export const assignTask = async (req, res) => {
  let task;

  try {
    const {
      userId,
      title,
      description,
      priority,
      dueDate,
      questions,
    } = req.body;

    // Validate assigned user
    if (!mongoose.isValidObjectId(userId)) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    // Validate task details
    if (!title?.trim() || !description?.trim() || !dueDate) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({
        message: "Title, description, and due date are required",
      });
    }

    if (
      priority &&
      !["low", "medium", "high"].includes(priority)
    ) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({
        message: "Priority must be low, medium, or high",
      });
    }

    // Parse questions (FormData sends JSON as a string)
    let parsedQuestions = [];

    if (questions) {
      try {
        parsedQuestions =
          typeof questions === "string"
            ? JSON.parse(questions)
            : questions;
      } catch {
        await removeUploadedFiles(req.files);
        return res.status(400).json({
          message: "Invalid questions data",
        });
      }
    }

    if (!Array.isArray(parsedQuestions)) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({
        message: "Questions must be an array",
      });
    }

    // Validate every question before creating the task
    for (const item of parsedQuestions) {
      if (
        !item.question?.trim() ||
        !["mcq", "text"].includes(item.questionType) ||
        !Number.isFinite(Number(item.weightage)) ||
        Number(item.weightage) <= 0
      ) {
        await removeUploadedFiles(req.files);
        return res.status(400).json({
          message: "Invalid question or weightage",
        });
      }

      if (item.questionType === "mcq") {
        const options = Array.isArray(item.options)
          ? item.options.map((option) => option.trim())
          : [];

        if (
          options.length < 2 ||
          options.some((option) => !option) ||
          new Set(options).size !== options.length ||
          !options.includes(item.correctAnswer?.trim())
        ) {
          await removeUploadedFiles(req.files);
          return res.status(400).json({
            message:
              "MCQ must have at least two unique options and a valid correct answer",
          });
        }
      }
    }

    // Check assigned user
    const assignedUser = await User.findById(userId);

    if (!assignedUser) {
      await removeUploadedFiles(req.files);
      return res.status(404).json({
        message: "Assigned user not found",
      });
    }

    // Create task
    task = await Task.create({
      title,
      description,
      priority: priority || "medium",
      dueDate,
      user: assignedUser._id,
      status: "pending",
      approvalStatus: "approved",
      rejectionReason: "",
      reviewedBy: req.user.id,
      reviewedAt: new Date(),
      attachments: attachmentMetadata(req.files, req.user.id),
    });

    // Save questions linked to this task
    if (parsedQuestions.length > 0) {
      const questionsToSave = parsedQuestions.map((item) => ({
        question: item.question.trim(),
        questionType: item.questionType,
        options:
          item.questionType === "mcq"
            ? item.options.map((option) => option.trim())
            : [],
        correctAnswer:
          item.questionType === "mcq"
            ? item.correctAnswer.trim()
            : undefined,
        weightage: Number(item.weightage),
        createdBy: req.user.id,
        task: task._id,
      }));

      await Question.insertMany(questionsToSave);
    }

    await task.populate("user", "name email");
    await task.populate("reviewedBy", "name email");

    return res.status(201).json({
      message: "Task assigned successfully",
      task,
    });

  } catch (error) {
  
    if (task) {
      await Task.findByIdAndDelete(task._id);
    }

    await removeUploadedFiles(req.files);

    console.error("Assign task error:", error.message);

    return res.status(400).json({
      message: error.message || "Failed to assign task",
    });
  }
};

export const updateTaskApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { approvalStatus, rejectionReason } = req.body;

    
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid task ID",
      });
    }

    
    if (!["approved", "rejected"].includes(approvalStatus)) {
      return res.status(400).json({
        message: "Approval status must be approved or rejected",
      });
    }

    if (
      approvalStatus === "rejected" &&
      (!rejectionReason || !rejectionReason.trim())
    ) {
      return res.status(400).json({
        message: "Rejection reason is required",
      });
    }
    
    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }
    task.approvalStatus = approvalStatus;

    task.rejectionReason =
      approvalStatus === "rejected"
        ? rejectionReason.trim()
        : "";

    task.reviewedBy = req.user.id;
    task.reviewedAt = new Date();

    await task.save();

    await task.populate("user", "name email");
    await task.populate("reviewedBy", "name email");

    res.status(200).json({
      message: `Task ${approvalStatus} successfully`,
      task,
    });
  } catch (error) {
    console.error("Task approval error:", error.message);

    res.status(500).json({
      message: "Failed to update task approval",
    });
  }
};

export const getTaskAnalytics = async (req, res) => {
  const range = req.query.range || "weekly";
  if (!["weekly", "monthly"].includes(range)) {
    return res.status(400).json({ message: "Range must be weekly or monthly." });
  }

  try {
    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    let startDate;
    let endDate;
    const buckets = [];

    if (range === "weekly") {
      startDate = new Date(todayUtc);
      startDate.setUTCDate(startDate.getUTCDate() - 6);
      endDate = new Date(todayUtc);
      endDate.setUTCDate(endDate.getUTCDate() + 1);
      for (let index = 0; index < 7; index += 1) {
        const date = new Date(startDate);
        date.setUTCDate(date.getUTCDate() + index);
        buckets.push(date.toISOString().slice(0, 10));
      }
    } else {
      startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
      endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
      for (let index = 0; index < 12; index += 1) {
        const date = new Date(startDate);
        date.setUTCMonth(date.getUTCMonth() + index);
        buckets.push(date.toISOString().slice(0, 7));
      }
    }

    const format = range === "weekly" ? "%Y-%m-%d" : "%Y-%m";
    const [result] = await Task.aggregate([
      {
        $facet: {
          statuses: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          created: [
            { $match: { createdAt: { $gte: startDate, $lt: endDate } } },
            { $group: { _id: { $dateToString: { format, date: "$createdAt", timezone: "UTC" } }, count: { $sum: 1 } } },
          ],
          completed: [
            { $match: { status: "completed", completedAt: { $gte: startDate, $lt: endDate } } },
            { $group: { _id: { $dateToString: { format, date: "$completedAt", timezone: "UTC" } }, count: { $sum: 1 } } },
          ],
        },
      },
    ]);

    const statusCounts = { pending: 0, "in-progress": 0, completed: 0 };
    for (const item of result.statuses) {
      if (Object.hasOwn(statusCounts, item._id)) statusCounts[item._id] = item.count;
    }
    const createdCounts = new Map(result.created.map((item) => [item._id, item.count]));
    const completedCounts = new Map(result.completed.map((item) => [item._id, item.count]));

    res.status(200).json({
      range,
      statusCounts,
      activity: buckets.map((date) => ({
        date,
        created: createdCounts.get(date) || 0,
        completed: completedCounts.get(date) || 0,
      })),
    });
  } catch (error) {
    console.error("Task analytics error:", error.message);
    res.status(500).json({ message: "Failed to load task analytics." });
  }
};

