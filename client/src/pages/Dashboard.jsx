
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../app/authSlice";
import { assessmentApi } from "../app/assessmentApi";
import QuestionManager from "../components/Questions.jsx/QuestionManager";

import {
  fetchTasks,
  addTask,
  updateTask,
  deleteTask,
  clearActionError,
} from "../app/taskSlice";

import TaskBoard from "../components/TaskBoard";
import AttachmentPicker from "../components/AttachmentPicker";
import AttachmentList from "../components/AttachmentList";
import StudentAssessments from "../components/StudentAssessments";
import API from "../api/axios";

import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  Button,
  Container,
  Paper,
  Stack,
  Chip,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Divider,
  Radio,
  RadioGroup,
  FormControlLabel,
} from "@mui/material";

function Dashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Task creation questions
  const [questions, setQuestions] = useState([]);

  // Assessment questions
  const [viewQuestions, setViewQuestions] = useState([]);
  const [selectedTaskTitle, setSelectedTaskTitle] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  const [answers, setAnswers] = useState({});
  const [existingSubmission, setExistingSubmission] = useState(null);

  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsError, setQuestionsError] = useState("");
  const [questionsDialogOpen, setQuestionsDialogOpen] = useState(false);

  const [submittingAnswers, setSubmittingAnswers] = useState(false);
  const [submissionError, setSubmissionError] = useState("");

  const { tasks, loading, error, actionError } = useSelector(
    (state) => state.tasks
  );

  useEffect(() => {
    dispatch(fetchTasks());
  }, [dispatch]);

  const updateTaskFromUI = (taskId, taskData) => {
    return dispatch(updateTask({ taskId, taskData })).unwrap();
  };

  const [activeFilter, setActiveFilter] = useState("all");
  const [deletingId, setDeletingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [viewMode, setViewMode] = useState("list");

  const [dialogType, setDialogType] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const [formError, setFormError] = useState("");
  const [editError, setEditError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const initialFormData = {
    title: "",
    description: "",
    status: "pending",
    priority: "medium",
    dueDate: "",
  };

  const [formData, setFormData] = useState(initialFormData);
  const [editData, setEditData] = useState(initialFormData);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [removedAttachments, setRemovedAttachments] = useState([]);

  const validateTaskFields = ({ title, description }) => {
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();

    if (!cleanTitle) {
      return "Task title is required.";
    }

    if (cleanTitle.length < 3) {
      return "Task title must be at least 3 characters.";
    }

    if (!cleanDescription) {
      return "Task description is required.";
    }

    if (cleanDescription.length < 5) {
      return "Description must be at least 5 characters.";
    }

    return "";
  };

  const handleLogout = () => {
    dispatch(assessmentApi.util.resetApiState());
    dispatch(logout());
    navigate("/login");
  };

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleEditChange = (event) => {
    setEditData({
      ...editData,
      [event.target.name]: event.target.value,
    });
  };

  // Open Add Task dialog
  const handleOpen = () => {
    setFormError("");
    dispatch(clearActionError());
    setSuccessMessage("");
    setFormData(initialFormData);
    setSelectedFiles([]);
    setQuestions([]);
    setDialogType("add");
  };

  const handleClose = () => {
    if (submitting) return;

    setDialogType(null);
    setFormError("");
  };

  // Create Task
  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationError = validateTaskFields(formData);

    if (validationError) {
      setFormError(validationError);
      return;
    }

    try {
      setSubmitting(true);
      setFormError("");
      dispatch(clearActionError());
      setSuccessMessage("");

      const payload = new FormData();

      payload.append("title", formData.title.trim());
      payload.append("description", formData.description.trim());
      payload.append("priority", formData.priority);

      if (formData.dueDate) {
        payload.append("dueDate", formData.dueDate);
      }

      selectedFiles.forEach((file) => {
        payload.append("attachments", file);
      });

      payload.append("questions", JSON.stringify(questions));

      await dispatch(addTask(payload)).unwrap();

      setFormData(initialFormData);
      setSelectedFiles([]);
      setQuestions([]);
      setDialogType(null);
      setSuccessMessage("Task created successfully!");
    } catch (err) {
      dispatch(clearActionError());

      setFormError(
        typeof err === "string"
          ? err
          : err.response?.data?.message || "Failed to create task"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Task
  const handleDelete = async (taskId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmDelete) return;

    try {
      setDeletingId(taskId);
      dispatch(clearActionError());
      setSuccessMessage("");

      await dispatch(deleteTask(taskId)).unwrap();

      setSuccessMessage("Task deleted successfully!");
    } catch {
      // Redux stores the action error
    } finally {
      setDeletingId(null);
    }
  };

  // Load questions and previous submission
  const handleViewQuestions = async (task) => {
    setSelectedTaskTitle(task.title);
    setSelectedTaskId(task._id);

    setViewQuestions([]);
    setAnswers({});
    setExistingSubmission(null);

    setQuestionsError("");
    setSubmissionError("");

    setQuestionsDialogOpen(true);

    try {
      setQuestionsLoading(true);

      const [questionsResponse, submissionResponse] =
        await Promise.all([
          API.get(`/task-submissions/questions/${task._id}`),
          API.get(`/task-submissions/${task._id}`),
        ]);

      const fetchedQuestions =
        questionsResponse.data.questions || [];

      const previousSubmission =
        submissionResponse.data.submissions?.[0] || null;

      setViewQuestions(fetchedQuestions);
      setExistingSubmission(previousSubmission);

      const initialAnswers = {};

      fetchedQuestions.forEach((question) => {
        initialAnswers[question._id] = "";
      });

      setAnswers(initialAnswers);
    } catch (err) {
      console.error("Load assessment error:", err);

      setQuestionsError(
        err.response?.data?.message ||
          "Failed to load questions. Please try again."
      );
    } finally {
      setQuestionsLoading(false);
    }
  };

  // Close Assessment dialog
  const handleCloseQuestions = () => {
    if (questionsLoading || submittingAnswers) return;

    setQuestionsDialogOpen(false);

    setViewQuestions([]);
    setAnswers({});
    setExistingSubmission(null);

    setQuestionsError("");
    setSubmissionError("");

    setSelectedTaskTitle("");
    setSelectedTaskId(null);
  };

  // Handle MCQ and text answers
  const handleAnswerChange = (questionId, answer) => {
    setAnswers((previousAnswers) => ({
      ...previousAnswers,
      [questionId]: answer,
    }));
  };

  // Submit Assessment
  const handleSubmitAnswers = async () => {
    setSubmissionError("");

    const unansweredQuestion = viewQuestions.find(
      (question) => !answers[question._id]?.trim()
    );

    if (unansweredQuestion) {
      setSubmissionError(
        "Please answer all questions before submitting."
      );
      return;
    }

    const hasInvalidWeightage = viewQuestions.some(
      (question) =>
        typeof question.weightage !== "number" ||
        question.weightage <= 0
    );

    if (hasInvalidWeightage) {
      setSubmissionError(
        "One or more questions do not have valid marks assigned. Please contact the admin."
      );
      return;
    }

    const formattedAnswers = viewQuestions.map((question) => ({
      questionId: question._id,
      answer: answers[question._id].trim(),
    }));

    try {
      setSubmittingAnswers(true);

      await API.post("/task-submissions", {
        taskId: selectedTaskId,
        answers: formattedAnswers,
      });

      // Retrieve the saved submission and evaluation
      const response = await API.get(
        `/task-submissions/${selectedTaskId}`
      );

      const savedSubmission =
        response.data.submissions?.[0] || null;

      setExistingSubmission(savedSubmission);

      if (!savedSubmission) {
        setSubmissionError(
          "Your answers were submitted, but the result could not be loaded. Please refresh."
        );
      }
    } catch (err) {
      console.error("Submit assessment error:", err);

      setSubmissionError(
        err.response?.data?.message ||
          "Failed to submit answers. Please try again."
      );
    } finally {
      setSubmittingAnswers(false);
    }
  };

  // Open Edit Task dialog
  const handleEditOpen = (task) => {
    setEditingId(task._id);
    setEditError("");

    dispatch(clearActionError());
    setSuccessMessage("");

    setEditData({
      title: task.title || "",
      description: task.description || "",
      status: task.status || "pending",
      priority: task.priority || "medium",
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().split("T")[0]
        : "",
    });

    setSelectedFiles([]);
    setRemovedAttachments([]);
    setDialogType("edit");
  };

  const handleEditClose = () => {
    if (updating) return;

    setDialogType(null);
    setEditingId(null);
    setEditError("");
    setSelectedFiles([]);
    setRemovedAttachments([]);
  };

  // Update Task
  const handleUpdate = async (event) => {
    event.preventDefault();

    const validationError = validateTaskFields(editData);

    if (validationError) {
      setEditError(validationError);
      return;
    }

    try {
      setUpdating(true);
      setEditError("");

      dispatch(clearActionError());
      setSuccessMessage("");

      const payload = new FormData();

      Object.entries({
        ...editData,
        title: editData.title.trim(),
        description: editData.description.trim(),
      }).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          payload.append(key, value);
        }
      });

      payload.append(
        "removeAttachmentIds",
        JSON.stringify(removedAttachments)
      );

      selectedFiles.forEach((file) => {
        payload.append("attachments", file);
      });

      await dispatch(
        updateTask({
          taskId: editingId,
          taskData: payload,
        })
      ).unwrap();

      setDialogType(null);
      setEditingId(null);
      setSelectedFiles([]);
      setRemovedAttachments([]);

      setSuccessMessage("Task updated successfully!");
    } catch (err) {
      dispatch(clearActionError());

      setEditError(
        typeof err === "string"
          ? err
          : err.response?.data?.message || "Failed to update task"
      );
    } finally {
      setUpdating(false);
    }
  };

  const pendingTasks = tasks.filter(
    (task) => task.status === "pending"
  ).length;

  const completedTasks = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const filteredTasks = tasks.filter((task) => {
    if (activeFilter === "all") return true;

    return task.status === activeFilter;
  });

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f5f6fa" }}>
      {/* Navbar */}
      <AppBar position="static" sx={{ bgcolor: "#4338ca" }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            My Task Manager
          </Typography>

          <Button color="inherit" onClick={handleLogout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 5 }}>
        <StudentAssessments />
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Welcome to Your Dashboard!
        </Typography>

        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Manage your tasks and stay productive.
        </Typography>

        {successMessage && (
          <Alert
            severity="success"
            sx={{ mb: 3 }}
            onClose={() => setSuccessMessage("")}
          >
            {successMessage}
          </Alert>
        )}

        {actionError && (
          <Alert
            severity="error"
            sx={{ mb: 3 }}
            onClose={() => dispatch(clearActionError())}
          >
            {actionError}
          </Alert>
        )}

        {loading ? (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              py: 5,
            }}
          >
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : (
          <>
            {/* Task Statistics */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(3, 1fr)",
                },
                gap: 3,
                mb: 5,
              }}
            >
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography color="text.secondary">
                  Total Tasks
                </Typography>

                <Typography variant="h4" fontWeight="bold">
                  {tasks.length}
                </Typography>
              </Paper>

              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography color="text.secondary">
                  Pending Tasks
                </Typography>

                <Typography variant="h4" color="warning.main">
                  {pendingTasks}
                </Typography>
              </Paper>

              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography color="text.secondary">
                  Completed Tasks
                </Typography>

                <Typography variant="h4" color="success.main">
                  {completedTasks}
                </Typography>
              </Paper>
            </Box>

            {/* Task Header */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "stretch", sm: "center" }}
              spacing={2}
              sx={{ mb: 3, width: "100%" }}
            >
              <Stack direction="row" alignItems="center" spacing={2}>
                <Typography variant="h5" fontWeight="bold">
                  My Tasks
                </Typography>

                <Button
                  variant="outlined"
                  onClick={() => dispatch(fetchTasks())}
                  disabled={loading}
                >
                  {loading ? "Refreshing..." : "Refresh Tasks"}
                </Button>
              </Stack>

              <Stack direction="row" spacing={1} flexWrap="wrap">
                <Button
                  variant={viewMode === "list" ? "contained" : "outlined"}
                  onClick={() => setViewMode("list")}
                >
                  List View
                </Button>

                <Button
                  variant={viewMode === "board" ? "contained" : "outlined"}
                  onClick={() => {
                    setViewMode("board");
                    setActiveFilter("all");
                  }}
                >
                  Board View
                </Button>

                <Button variant="contained" onClick={handleOpen}>
                  Add Task
                </Button>
              </Stack>
            </Stack>

            {/* Task Filters */}
            <Stack
              direction="row"
              spacing={1}
              flexWrap="wrap"
              sx={{ mb: 3, rowGap: 1 }}
            >
              <Button
                variant={activeFilter === "all" ? "contained" : "outlined"}
                onClick={() => setActiveFilter("all")}
              >
                All ({tasks.length})
              </Button>

              <Button
                variant={
                  activeFilter === "pending" ? "contained" : "outlined"
                }
                onClick={() => setActiveFilter("pending")}
              >
                Pending ({pendingTasks})
              </Button>

              <Button
                variant={
                  activeFilter === "completed" ? "contained" : "outlined"
                }
                onClick={() => setActiveFilter("completed")}
              >
                Completed ({completedTasks})
              </Button>
            </Stack>

            {/* Task List or Board */}
            {viewMode === "board" ? (
              <TaskBoard
                tasks={tasks}
                updateTask={updateTaskFromUI}
                onEdit={handleEditOpen}
                onDelete={handleDelete}
                deletingId={deletingId}
              />
            ) : (
              <>
                {tasks.length === 0 ? (
                  <Paper sx={{ p: 4, textAlign: "center" }}>
                    <Typography color="text.secondary">
                      You don't have any tasks yet. Add your first task!
                    </Typography>
                  </Paper>
                ) : filteredTasks.length === 0 ? (
                  <Paper sx={{ p: 4, textAlign: "center" }}>
                    <Typography color="text.secondary">
                      No {activeFilter} tasks found.
                    </Typography>
                  </Paper>
                ) : (
                  <Stack spacing={2}>
                    {filteredTasks.map((task) => (
                      <Paper
                        key={task._id}
                        sx={{
                          p: 3,
                          borderRadius: 3,
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: 2,
                        }}
                      >
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography variant="h6" fontWeight="bold">
                            {task.title}
                          </Typography>

                          <Typography color="text.secondary">
                            {task.description}
                          </Typography>

                          <AttachmentList
                            taskId={task._id}
                            attachments={task.attachments}
                          />

                          {task.dueDate && (
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{ mt: 1 }}
                            >
                              Due: {new Date(task.dueDate).toLocaleDateString()}
                            </Typography>
                          )}

                          {task.approvalStatus === "rejected" &&
                            task.rejectionReason && (
                              <Alert severity="error" sx={{ mt: 2 }}>
                                <strong>Admin Feedback:</strong>{" "}
                                {task.rejectionReason}
                              </Alert>
                            )}
                        </Box>

                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                          flexWrap="wrap"
                        >
                          <Chip
                            label={task.priority}
                            color={
                              task.priority === "high"
                                ? "error"
                                : task.priority === "medium"
                                ? "warning"
                                : "success"
                            }
                          />

                          <Chip
                            label={task.status}
                            color={
                              task.status === "completed"
                                ? "success"
                                : "default"
                            }
                          />

                          <Chip
                            label={`Admin Review: ${
                              task.approvalStatus || "pending"
                            }`}
                            color={
                              task.approvalStatus === "approved"
                                ? "success"
                                : task.approvalStatus === "rejected"
                                ? "error"
                                : "warning"
                            }
                          />

                          <Button
                            variant="outlined"
                            onClick={() => handleViewQuestions(task)}
                            disabled={deletingId === task._id}
                          >
                            View Questions
                          </Button>

                          <Button
                            variant="outlined"
                            color="primary"
                            onClick={() => handleEditOpen(task)}
                            disabled={deletingId === task._id}
                          >
                            Edit
                          </Button>

                          <Button
                            color="error"
                            variant="outlined"
                            disabled={deletingId === task._id}
                            onClick={() => handleDelete(task._id)}
                          >
                            {deletingId === task._id
                              ? "Deleting..."
                              : "Delete"}
                          </Button>
                        </Stack>
                      </Paper>
                    ))}
                  </Stack>
                )}
              </>
            )}
          </>
        )}

        {/* Add Task Dialog */}
        <Dialog
          open={dialogType === "add"}
          onClose={handleClose}
          fullWidth
          maxWidth="sm"
        >
          <Box component="form" onSubmit={handleSubmit}>
            <DialogTitle>Add New Task</DialogTitle>

            <DialogContent>
              <Stack spacing={2} sx={{ pt: 1 }}>
                {formError && (
                  <Alert severity="error">{formError}</Alert>
                )}

                <TextField
                  label="Task Title"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  fullWidth
                  required
                  inputProps={{ minLength: 3 }}
                />

                <TextField
                  label="Description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  fullWidth
                  multiline
                  rows={3}
                  required
                  inputProps={{ minLength: 5 }}
                />

                <TextField
                  select
                  label="Status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  fullWidth
                >
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="completed">Completed</MenuItem>
                </TextField>

                <TextField
                  select
                  label="Priority"
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  fullWidth
                >
                  <MenuItem value="low">Low</MenuItem>
                  <MenuItem value="medium">Medium</MenuItem>
                  <MenuItem value="high">High</MenuItem>
                </TextField>

                <Box>
                  <Typography
                    variant="body2"
                    fontWeight={500}
                    sx={{ mb: 1 }}
                  >
                    Due Date
                  </Typography>

                  <TextField
                    name="dueDate"
                    type="date"
                    value={formData.dueDate}
                    onChange={handleChange}
                    fullWidth
                    inputProps={{ "aria-label": "Due Date" }}
                  />
                </Box>

                <AttachmentPicker
                  files={selectedFiles}
                  onChange={setSelectedFiles}
                />

                <QuestionManager
                  questions={questions}
                  setQuestions={setQuestions}
                />
              </Stack>
            </DialogContent>

            <DialogActions sx={{ p: 3 }}>
              <Button onClick={handleClose} disabled={submitting}>
                Cancel
              </Button>

              <Button
                type="submit"
                variant="contained"
                disabled={submitting}
              >
                {submitting ? "Saving..." : "Save Task"}
              </Button>
            </DialogActions>
          </Box>
        </Dialog>

        {/* Edit Task Dialog */}
        <Dialog
          open={dialogType === "edit"}
          onClose={handleEditClose}
          fullWidth
          maxWidth="sm"
        >
          <Box component="form" onSubmit={handleUpdate}>
            <DialogTitle>Edit Task</DialogTitle>

            <DialogContent>
              <Stack spacing={2} sx={{ pt: 1 }}>
                {editError && (
                  <Alert severity="error">{editError}</Alert>
                )}

                <TextField
                  label="Task Title"
                  name="title"
                  value={editData.title}
                  onChange={handleEditChange}
                  fullWidth
                  required
                  inputProps={{ minLength: 3 }}
                />

                <TextField
                  label="Description"
                  name="description"
                  value={editData.description}
                  onChange={handleEditChange}
                  fullWidth
                  multiline
                  rows={3}
                  required
                  inputProps={{ minLength: 5 }}
                />

                <TextField
                  select
                  label="Status"
                  name="status"
                  value={editData.status}
                  onChange={handleEditChange}
                  fullWidth
                >
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="completed">Completed</MenuItem>
                </TextField>

                <TextField
                  select
                  label="Priority"
                  name="priority"
                  value={editData.priority}
                  onChange={handleEditChange}
                  fullWidth
                >
                  <MenuItem value="low">Low</MenuItem>
                  <MenuItem value="medium">Medium</MenuItem>
                  <MenuItem value="high">High</MenuItem>
                </TextField>

                <Box>
                  <Typography
                    variant="body2"
                    fontWeight={500}
                    sx={{ mb: 1 }}
                  >
                    Due Date
                  </Typography>

                  <TextField
                    name="dueDate"
                    type="date"
                    value={editData.dueDate}
                    onChange={handleEditChange}
                    fullWidth
                    inputProps={{ "aria-label": "Due Date" }}
                  />
                </Box>

                {(() => {
                  const task = tasks.find(
                    (item) => item._id === editingId
                  );

                  const retained = (task?.attachments || []).filter(
                    (item) =>
                      !removedAttachments.includes(item.filename)
                  );

                  return (
                    <>
                      <AttachmentList
                        taskId={editingId}
                        attachments={retained}
                      />

                      {retained.map((item) => (
                        <Button
                          key={item.filename}
                          size="small"
                          color="error"
                          onClick={() =>
                            setRemovedAttachments((ids) => [
                              ...ids,
                              item.filename,
                            ])
                          }
                        >
                          Remove {item.originalName}
                        </Button>
                      ))}

                      <AttachmentPicker
                        files={selectedFiles}
                        onChange={setSelectedFiles}
                        maxExisting={retained.length}
                      />
                    </>
                  );
                })()}
              </Stack>
            </DialogContent>

            <DialogActions sx={{ p: 3 }}>
              <Button onClick={handleEditClose} disabled={updating}>
                Cancel
              </Button>

              <Button
                type="submit"
                variant="contained"
                disabled={updating}
              >
                {updating ? "Updating..." : "Update Task"}
              </Button>
            </DialogActions>
          </Box>
        </Dialog>

        {/* User Assessment Dialog */}
        <Dialog
          open={questionsDialogOpen}
          onClose={handleCloseQuestions}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>
            Assessment - {selectedTaskTitle}
          </DialogTitle>

          <DialogContent dividers>
            {questionsLoading ? (
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  py: 4,
                }}
              >
                <CircularProgress />
              </Box>
            ) : questionsError ? (
              <Alert severity="error">{questionsError}</Alert>
            ) : viewQuestions.length === 0 ? (
              <Typography color="text.secondary" sx={{ py: 2 }}>
                No questions have been added to this task.
              </Typography>
            ) : existingSubmission ? (
              // Submitted Assessment Results
              <Stack spacing={3}>
                <Alert severity="success">
                  Your answers have been submitted.
                </Alert>

                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="h6">
                    Assessment Result
                  </Typography>

                  <Typography
                    variant="h4"
                    fontWeight="bold"
                    sx={{ mt: 1 }}
                  >
                    {existingSubmission.totalMarksObtained ?? 0} /{" "}
                    {existingSubmission.totalMarks}
                  </Typography>

                  <Chip
                    sx={{ mt: 1 }}
                    label={
                      existingSubmission.status === "evaluated"
                        ? "Evaluation Complete"
                        : "Evaluation Pending"
                    }
                    color={
                      existingSubmission.status === "evaluated"
                        ? "success"
                        : "warning"
                    }
                  />
                </Paper>

                {existingSubmission.answers?.map((item, index) => {
                  const question = item.question;

                  return (
                    <Box key={item._id}>
                      <Typography fontWeight="bold">
                        {index + 1}.{" "}
                        {question?.question || "Question"}
                      </Typography>

                      <Typography sx={{ mt: 1 }}>
                        Your answer: {item.answer}
                      </Typography>

                      {question?.questionType === "mcq" ? (
                        <>
                          <Typography
                            color={
                              item.isCorrect
                                ? "success.main"
                                : "error.main"
                            }
                            sx={{ mt: 1 }}
                          >
                            {item.isCorrect
                              ? "Correct answer"
                              : "Incorrect answer"}
                          </Typography>

                          <Typography color="success.main">
                            Correct option: {question.correctAnswer}
                          </Typography>

                          <Typography
                            variant="body2"
                            color="text.secondary"
                          >
                            Marks: {item.marksObtained} /{" "}
                            {item.maxMarks}
                          </Typography>
                        </>
                      ) : (
                        <>
                          <Chip
                            size="small"
                            sx={{ mt: 1 }}
                            label={
                              item.evaluationStatus === "pending"
                                ? "Awaiting Admin Evaluation"
                                : "Evaluated"
                            }
                            color={
                              item.evaluationStatus === "pending"
                                ? "warning"
                                : "success"
                            }
                          />

                          {item.evaluationStatus === "evaluated" && (
                            <Typography
                              variant="body2"
                              sx={{ mt: 1 }}
                            >
                              Marks: {item.marksObtained} /{" "}
                              {item.maxMarks}
                            </Typography>
                          )}
                        </>
                      )}

                      {index !==
                        existingSubmission.answers.length - 1 && (
                        <Divider sx={{ mt: 2 }} />
                      )}
                    </Box>
                  );
                })}
              </Stack>
            ) : (
              // Assessment Form
              <Stack spacing={3}>
                <Alert severity="info">
                  Answer all questions and submit your assessment.
                </Alert>

                {viewQuestions.map((item, index) => (
                  <Box key={item._id}>
                    <Typography fontWeight="bold" sx={{ mb: 1 }}>
                      {index + 1}. {item.question}
                    </Typography>

                    <Chip
                      size="small"
                      label={
                        item.questionType === "mcq"
                          ? "Multiple Choice"
                          : "Text Question"
                      }
                    />

                    {typeof item.weightage === "number" && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mt: 1 }}
                      >
                        Marks: {item.weightage}
                      </Typography>
                    )}

                    {item.questionType === "mcq" ? (
                      <RadioGroup
                        value={answers[item._id] || ""}
                        onChange={(event) =>
                          handleAnswerChange(
                            item._id,
                            event.target.value
                          )
                        }
                        sx={{ mt: 1 }}
                      >
                        {(item.options || []).map(
                          (option, optionIndex) => (
                            <FormControlLabel
                              key={optionIndex}
                              value={option}
                              control={<Radio />}
                              label={option}
                            />
                          )
                        )}
                      </RadioGroup>
                    ) : (
                      <TextField
                        fullWidth
                        multiline
                        rows={3}
                        placeholder="Write your answer here..."
                        value={answers[item._id] || ""}
                        onChange={(event) =>
                          handleAnswerChange(
                            item._id,
                            event.target.value
                          )
                        }
                        sx={{ mt: 2 }}
                      />
                    )}

                    {index !== viewQuestions.length - 1 && (
                      <Divider sx={{ mt: 2 }} />
                    )}
                  </Box>
                ))}
              </Stack>
            )}

            {submissionError && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {submissionError}
              </Alert>
            )}
          </DialogContent>

          <DialogActions sx={{ p: 2 }}>
            {!existingSubmission &&
              !questionsLoading &&
              viewQuestions.length > 0 && (
                <Button
                  variant="contained"
                  onClick={handleSubmitAnswers}
                  disabled={submittingAnswers}
                >
                  {submittingAnswers
                    ? "Submitting..."
                    : "Submit Assessment"}
                </Button>
              )}

            <Button
              onClick={handleCloseQuestions}
              disabled={questionsLoading || submittingAnswers}
            >
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
}

export default Dashboard;
