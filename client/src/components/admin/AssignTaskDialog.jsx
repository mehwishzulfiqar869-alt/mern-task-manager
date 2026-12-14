
import { useState } from "react";
import API from "../../api/axios";
import AttachmentPicker from "../AttachmentPicker";
import QuestionManager from "../Questions.jsx/QuestionManager";

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  MenuItem,
  Alert,
  CircularProgress,
  Stack,
} from "@mui/material";

const initialFormData = {
  userId: "",
  title: "",
  description: "",
  priority: "medium",
  dueDate: "",
};

function AssignTaskDialog({ open, onClose, users, onAssigned }) {
  const [formData, setFormData] = useState(initialFormData);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [files, setFiles] = useState([]);
  const [questions, setQuestions] = useState([]);

  const regularUsers = users.filter((user) => user.role === "user");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setFormData(initialFormData);
    setFiles([]);
    setQuestions([]);
    setError("");
  };

  const handleClose = () => {
    if (submitting) return;

    resetForm();
    onClose();
  };

  const validateQuestions = () => {
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const questionNumber = i + 1;

      if (!q.question?.trim()) {
        return `Please enter question ${questionNumber}.`;
      }

      const weightage = Number(q.weightage);

      if (!Number.isFinite(weightage) || weightage <= 0) {
        return `Please enter a valid weightage for question ${questionNumber}.`;
      }

      if (q.questionType === "mcq") {
        const options = q.options.map((option) => option.trim());
        const nonEmptyOptions = options.filter(Boolean);

        if (nonEmptyOptions.length < 2) {
          return `Question ${questionNumber} must have at least two options.`;
        }

        if (new Set(nonEmptyOptions).size !== nonEmptyOptions.length) {
          return `Question ${questionNumber} contains duplicate options.`;
        }

        if (!q.correctAnswer?.trim()) {
          return `Please select the correct answer for question ${questionNumber}.`;
        }

        if (!nonEmptyOptions.includes(q.correctAnswer.trim())) {
          return `The correct answer for question ${questionNumber} must match one of its options.`;
        }
      }
    }

    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!formData.userId) {
      setError("Please select a user.");
      return;
    }

    if (formData.title.trim().length < 5) {
      setError("Task title must be at least 5 characters.");
      return;
    }

    if (formData.description.trim().length < 6) {
      setError("Description must be at least 6 characters.");
      return;
    }

    if (!formData.dueDate) {
      setError("Please select a due date.");
      return;
    }

    const questionError = validateQuestions();

    if (questionError) {
      setError(questionError);
      return;
    }

    setSubmitting(true);

    try {
      const payload = new FormData();

      Object.entries({
        ...formData,
        title: formData.title.trim(),
        description: formData.description.trim(),
      }).forEach(([key, value]) => {
        payload.append(key, value);
      });

      const formattedQuestions = questions.map((q) => ({
        question: q.question.trim(),
        questionType: q.questionType,
        options:
          q.questionType === "mcq"
            ? q.options.map((option) => option.trim())
            : [],
        correctAnswer:
          q.questionType === "mcq"
            ? q.correctAnswer.trim()
            : undefined,
        weightage: Number(q.weightage),
      }));

      payload.append("questions", JSON.stringify(formattedQuestions));

      files.forEach((file) => {
        payload.append("attachments", file);
      });

      const response = await API.post(
        "/admin/tasks/assign",
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      onAssigned(response.data.task, response.data.message);

      resetForm();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to assign task. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>Assign Task to User</DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && (
              <Alert severity="error">
                {error}
              </Alert>
            )}

            <TextField
              select
              fullWidth
              required
              name="userId"
              label="Select User"
              value={formData.userId}
              onChange={handleChange}
            >
              {regularUsers.length === 0 ? (
                <MenuItem disabled value="">
                  No regular users available
                </MenuItem>
              ) : (
                regularUsers.map((user) => (
                  <MenuItem key={user._id} value={user._id}>
                    {user.name} ({user.email})
                  </MenuItem>
                ))
              )}
            </TextField>

            <TextField
              fullWidth
              required
              name="title"
              label="Task Title"
              value={formData.title}
              onChange={handleChange}
              inputProps={{ minLength: 5 }}
            />

            <TextField
              fullWidth
              required
              multiline
              minRows={3}
              name="description"
              label="Task Description"
              value={formData.description}
              onChange={handleChange}
              inputProps={{ minLength: 6 }}
            />

            <TextField
              select
              fullWidth
              name="priority"
              label="Priority"
              value={formData.priority}
              onChange={handleChange}
            >
              <MenuItem value="low">Low</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="high">High</MenuItem>
            </TextField>

            <Box>
              <Typography
                variant="body2"
                fontWeight="medium"
                sx={{ mb: 1 }}
              >
                Due Date
              </Typography>

              <TextField
                fullWidth
                required
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                inputProps={{
                  min: new Date().toISOString().split("T")[0],
                }}
              />
            </Box>

            <AttachmentPicker
              files={files}
              onChange={setFiles}
            />

            {/* Questions and weightage */}
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6" gutterBottom>
                Task Questions
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mb: 2 }}
              >
                Add MCQ or text questions and assign marks to each question.
              </Typography>

              <QuestionManager
                questions={questions}
                setQuestions={setQuestions}
                isAdmin={true}
              />
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            variant="contained"
            disabled={submitting || regularUsers.length === 0}
          >
            {submitting ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              "Assign Task"
            )}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default AssignTaskDialog;
