
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import AssignTaskDialog from "../components/admin/AssignTaskDialog";
import AttachmentList from "../components/AttachmentList";
import AddUserDialog from "../components/admin/AddUserDialog";
import { useDispatch } from "react-redux";
import { logout } from "../app/authSlice";
import { assessmentApi } from "../app/assessmentApi";
import CreateAssessment from "../components/CreateAssessment";
import AssessmentQuestionManager from "../components/AssessmentQuestionManager";
import AdminAssessmentEvaluation from "../components/AdminAssessmentEvaluation";

import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Container,
  Paper,
  Box,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Chip,
  CircularProgress,
  Alert,
  MenuItem,
  Select,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Divider,
  Badge,
  IconButton,
  Menu,
  ListItemText,
  Tooltip
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";

import {
  useGetNotificationsQuery,
  useMarkNotificationAsReadMutation,
} from "../app/assessmentApi";

import socket from "../socket";

function AdminDashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();


  const [notificationAnchor, setNotificationAnchor] = useState(null);
  const [selectedEvaluationAttemptId, setSelectedEvaluationAttemptId] =
  useState("");

const { data: notificationData } = useGetNotificationsQuery();

const [markNotificationAsRead] =
  useMarkNotificationAsReadMutation();

const notifications = notificationData?.notifications || [];

const unreadCount = notifications.filter(
  (notification) => !notification.isRead
).length;

const handleNotificationClick = async (notification) => {
  try {
   
    if (!notification.isRead) {
      await markNotificationAsRead(notification._id).unwrap();
    }

    setNotificationAnchor(null);

    await Promise.all([
      dispatch(
        assessmentApi.endpoints.getAttemptsForEvaluation.initiate()
      ).unwrap(),

      dispatch(
        assessmentApi.endpoints.getAttemptForEvaluation.initiate(
          notification.relatedAttempt
        )
      ).unwrap(),
    ]);

    setSelectedEvaluationAttemptId(notification.relatedAttempt);

    setOpenEvaluationDialog(true);
  } catch (error) {
    console.error("Failed to open assessment evaluation:", error);
  }
};

useEffect(() => {
  const handleNewNotification = () => {
    dispatch(
      assessmentApi.util.invalidateTags(["Notification"])
    );
  };

  socket.on("newNotification", handleNewNotification);

  return () => {
    socket.off("newNotification", handleNewNotification);
  };
}, [dispatch]);

  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);

  const [usersLoading, setUsersLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [addUserDialogOpen, setAddUserDialogOpen] = useState(false);

  const [usersError, setUsersError] = useState("");
  const [tasksError, setTasksError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");


  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const [questionsDialogOpen, setQuestionsDialogOpen] = useState(false);
  const [viewQuestions, setViewQuestions] = useState([]);
  const [selectedTaskTitle, setSelectedTaskTitle] = useState("");
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsError, setQuestionsError] = useState("");

  const [submissions, setSubmissions] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [marksInputs, setMarksInputs] = useState({});
  const [savingAnswerId, setSavingAnswerId] = useState(null);
  const [evaluationError, setEvaluationError] = useState("");
  const [evaluationSuccess, setEvaluationSuccess] = useState("");

  const [openAssessmentDialog, setOpenAssessmentDialog] = useState(false);

  
  const [openEvaluationDialog, setOpenEvaluationDialog] = useState(false);

  const currentUserId = (() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      return user?.id || user?._id || "";
    } catch {
      return "";
    }
  })();

  useEffect(() => {
    let ignore = false;

    const config = {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    };

    const fetchUsers = async () => {
      try {
        const response = await API.get("/admin/users", config);

        if (!ignore) {
          setUsers(response.data.users || []);
        }
      } catch (err) {
        if (!ignore) {
          setUsersError(
            err.response?.data?.message || "Failed to fetch users."
          );
        }
      } finally {
        if (!ignore) {
          setUsersLoading(false);
        }
      }
    };

    const fetchTasks = async () => {
      try {
        const response = await API.get("/admin/tasks", config);

        if (!ignore) {
          setTasks(response.data.tasks || []);
        }
      } catch (err) {
        if (!ignore) {
          setTasksError(
            err.response?.data?.message || "Failed to fetch tasks."
          );
        }
      } finally {
        if (!ignore) {
          setTasksLoading(false);
        }
      }
    };

    fetchUsers();
    fetchTasks();

    return () => {
      ignore = true;
    };
  }, []);

  const handleViewQuestions = async (task) => {
    setSelectedTaskTitle(task.title);
    setViewQuestions([]);
    setSubmissions([]);
    setSelectedSubmission(null);
    setMarksInputs({});
    setQuestionsError("");
    setEvaluationError("");
    setEvaluationSuccess("");
    setQuestionsDialogOpen(true);

    try {
      setQuestionsLoading(true);

      const [questionsResponse, submissionsResponse] = await Promise.all([
        API.get(`/questions/task/${task._id}`),
        API.get(`/task-submissions/${task._id}`),
      ]);

      setViewQuestions(questionsResponse.data.questions || []);

      const fetchedSubmissions = submissionsResponse.data.submissions || [];

      setSubmissions(fetchedSubmissions);

      if (fetchedSubmissions.length > 0) {
        setSelectedSubmission(fetchedSubmissions[0]);
      }
    } catch (err) {
      setQuestionsError(
        err.response?.data?.message ||
          "Failed to load questions or submissions."
      );
    } finally {
      setQuestionsLoading(false);
    }
  };

  const handleCloseQuestions = () => {
    if (questionsLoading || savingAnswerId !== null) return;

    setQuestionsDialogOpen(false);
    setViewQuestions([]);
    setSubmissions([]);
    setSelectedSubmission(null);
    setMarksInputs({});
    setQuestionsError("");
    setEvaluationError("");
    setEvaluationSuccess("");
    setSelectedTaskTitle("");
  };

  const handleEvaluateAnswer = async (answer) => {
    const enteredMarks = marksInputs[answer._id];

    if (enteredMarks === undefined || enteredMarks === "") {
      setEvaluationError("Please enter marks before saving.");
      return;
    }

    const marksObtained = Number(enteredMarks);

    if (
      !Number.isFinite(marksObtained) ||
      marksObtained < 0 ||
      marksObtained > answer.maxMarks
    ) {
      setEvaluationError(
        `Marks must be between 0 and ${answer.maxMarks}.`
      );
      return;
    }

    if (!selectedSubmission) {
      setEvaluationError("Please select a submission.");
      return;
    }

    setEvaluationError("");
    setEvaluationSuccess("");
    setSavingAnswerId(answer._id);

    try {
      const response = await API.patch("/task-submissions/evaluate", {
        submissionId: selectedSubmission._id,
        answerId: answer._id,
        marksObtained,
      });

      const updatedSubmission = response.data.submission;

      setSelectedSubmission(updatedSubmission);

      setSubmissions((previous) =>
        previous.map((submission) =>
          submission._id === updatedSubmission._id
            ? updatedSubmission
            : submission
        )
      );

      setMarksInputs((previous) => ({
        ...previous,
        [answer._id]: "",
      }));

      setEvaluationSuccess(
        response.data.message || "Answer evaluated successfully."
      );
    } catch (err) {
      setEvaluationError(
        err.response?.data?.message ||
          "Failed to evaluate this answer."
      );
    } finally {
      setSavingAnswerId(null);
    }
  };

  const handleRoleChange = async (user) => {
    const newRole = user.role === "admin" ? "user" : "admin";

    setActionError("");
    setSuccess("");
    setUpdatingUserId(user._id);

    try {
      const response = await API.patch(
        `/admin/users/${user._id}/role`,
        { role: newRole },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      setUsers((prevUsers) =>
        prevUsers.map((item) =>
          item._id === user._id
            ? { ...item, role: response.data.user.role }
            : item
        )
      );

      setSuccess(response.data.message);
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to update user role."
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleTaskApproval = async (
    task,
    approvalStatus,
    reason = ""
  ) => {
    setActionError("");
    setSuccess("");
    setUpdatingTaskId(task._id);

    try {
      const response = await API.patch(
        `/admin/tasks/${task._id}/approval`,
        {
          approvalStatus,
          rejectionReason: reason,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      setTasks((prevTasks) =>
        prevTasks.map((item) =>
          item._id === task._id ? response.data.task : item
        )
      );

      setSuccess(response.data.message);

      if (approvalStatus === "rejected") {
        setRejectDialogOpen(false);
        setSelectedTask(null);
        setRejectionReason("");
      } else if (approvalStatus === "approved") {
        setApproveDialogOpen(false);
        setSelectedTask(null);
      }
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          "Failed to update task approval."
      );
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const openApproveDialog = (task) => {
    setSelectedTask(task);
    setActionError("");
    setApproveDialogOpen(true);
  };

  const closeApproveDialog = () => {
    if (updatingTaskId !== null) return;
    setApproveDialogOpen(false);
    setSelectedTask(null);
    setActionError("");
  };

  const openRejectDialog = (task) => {
    setSelectedTask(task);
    setRejectionReason("");
    setActionError("");
    setRejectDialogOpen(true);
  };

  const handleRejectSubmit = () => {
    if (!rejectionReason.trim()) {
      setActionError("Please Enter a Rejection Reason.");
      return;
    }

    handleTaskApproval(
      selectedTask,
      "rejected",
      rejectionReason.trim()
    );
  };

  const handleTaskAssigned = (newTask, message) => {
    setTasks((prevTasks) => [newTask, ...prevTasks]);

    setActionError("");
    setSuccess(message || "Task Assign successfully.");
  };

  const handleUserAdded = (newUser, message) => {
    setUsers((prevUsers) => [newUser, ...prevUsers]);

    setActionError("");
    setSuccess(message || "User Created Successfully.");
  };

  const handleLogout = () => {
    dispatch(assessmentApi.util.resetApiState());
    dispatch(logout());
    navigate("/login");
  };

  const getApprovalColor = (status) => {
    if (status === "approved") return "success";
    if (status === "rejected") return "error";
    return "warning";
  };

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Admin Dashboard
          </Typography>

          <Button
            color="inherit"
            onClick={() => navigate("/admin/analytics")}
            sx={{ mr: 1 }}
          >
            Analytics
          </Button>

          <Tooltip title="Notifications">
  <IconButton
    color="inherit"
    onClick={(event) => setNotificationAnchor(event.currentTarget)}
    sx={{ mr: 1 }}
  >
    <Badge badgeContent={unreadCount} color="error">
      <NotificationsIcon />
    </Badge>
  </IconButton>
</Tooltip>

<Menu
  anchorEl={notificationAnchor}
  open={Boolean(notificationAnchor)}
  onClose={() => setNotificationAnchor(null)}
  PaperProps={{ sx: { width: 360, maxHeight: 420 } }}
>
  {notifications.length === 0 ? (
    <MenuItem disabled>
      <ListItemText primary="No notifications" />
    </MenuItem>
  ) : (
    notifications.map((notification) => (
      <MenuItem
        key={notification._id}
        onClick={() => handleNotificationClick(notification)}
        sx={{
          whiteSpace: "normal",
          backgroundColor: notification.isRead
            ? "inherit"
            : "action.hover",
        }}
      >
        <ListItemText
          primary={notification.title}
          secondary={notification.message}
        />
      </MenuItem>
    ))
  )}

    <Divider />

  <MenuItem
    onClick={() => {
      setNotificationAnchor(null);
      navigate("/admin/notifications");
    }}
    sx={{ justifyContent: "center" }}
  >
    <Typography color="primary" fontWeight="bold">
      View All Notifications
    </Typography>
  </MenuItem>
</Menu>

          <Button color="inherit" onClick={handleLogout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ mt: 4, mb: 5 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            mb: 3,
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", sm: "center" },
              flexWrap: "wrap",
              gap: 2,
              width: "100%",
              mb: 3,
            }}
          >
            <Box>
              <Typography variant="h4" fontWeight="bold">
                Admin dashboard
              </Typography>

              <Typography color="text.secondary">
                Manage registered users and review their tasks.
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5} sx={{ flexShrink: 0 }}>
              <Button
                variant="outlined"
                onClick={() => setAddUserDialogOpen(true)}
              >
                Add User
              </Button>

              <Button
                variant="contained"
        
                onClick={() => setOpenAssessmentDialog(true)}
              >
                Create Assessment
              </Button>

           
              <Button
                variant="contained"
                onClick={() => setOpenEvaluationDialog(true)}
              >
                Assessment Evaluation
              </Button>

              <Dialog
                open={openAssessmentDialog}
                onClose={() => setOpenAssessmentDialog(false)}
                fullWidth
                maxWidth="sm"
              >
                <DialogTitle>Create Assessment</DialogTitle>

                <DialogContent>
                  <CreateAssessment  onCreated={() => setOpenAssessmentDialog(false)}/>
                </DialogContent>
              </Dialog>

              <Button
                variant="contained"
                onClick={() => setAssignDialogOpen(true)}
                disabled={usersLoading || users.length === 0}
              >
                Assign Task
              </Button>
            </Stack>
          </Box>
        </Box>

        <AssessmentQuestionManager />

        
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{ mb: 4 }}
        >
          <Paper sx={{ p: 2, flex: 1 }}>
            <Typography color="text.secondary">Total Users</Typography>
            <Typography variant="h4" fontWeight="bold">
              {users.length}
            </Typography>
          </Paper>

          <Paper sx={{ p: 2, flex: 1 }}>
            <Typography color="text.secondary">Administrators</Typography>
            <Typography variant="h4" fontWeight="bold">
              {users.filter((user) => user.role === "admin").length}
            </Typography>
          </Paper>

          <Paper sx={{ p: 2, flex: 1 }}>
            <Typography color="text.secondary">Total Tasks</Typography>
            <Typography variant="h4" fontWeight="bold">
              {tasks.length}
            </Typography>
          </Paper>

          <Paper sx={{ p: 2, flex: 1 }}>
            <Typography color="text.secondary">Awaiting Review</Typography>
            <Typography variant="h4" fontWeight="bold">
              {tasks.filter(
                (task) => (task.approvalStatus || "pending") === "pending"
              ).length}
            </Typography>
          </Paper>
        </Stack>

        {actionError && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            onClose={() => setActionError("")}
          >
            {actionError}
          </Alert>
        )}

        {success && (
          <Alert
            severity="success"
            sx={{ mb: 2 }}
            onClose={() => setSuccess("")}
          >
            {success}
          </Alert>
        )}

        <Box sx={{ mb: 5 }}>
          <Typography variant="h5" fontWeight="bold" sx={{ mb: 2 }}>
            User Management
          </Typography>

          {usersError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {usersError}
            </Alert>
          )}

          <TableContainer component={Paper}>
            {usersLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Name</strong></TableCell>
                    <TableCell><strong>Email</strong></TableCell>
                    <TableCell><strong>Role</strong></TableCell>
                    <TableCell><strong>Registered</strong></TableCell>
                    <TableCell align="center">
                      <strong>Action</strong>
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        No users found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((user) => {
                      const isCurrentUser = currentUserId === user._id;

                      return (
                        <TableRow key={user._id}>
                          <TableCell>{user.name}</TableCell>
                          <TableCell>{user.email}</TableCell>

                          <TableCell>
                            <Chip
                              label={user.role}
                              color={
                                user.role === "admin" ? "primary" : "default"
                              }
                            />
                          </TableCell>

                          <TableCell>
                            {user.createdAt
                              ? new Date(user.createdAt).toLocaleDateString()
                              : "—"}
                          </TableCell>

                          <TableCell align="center">
                            <Button
                              size="small"
                              variant="contained"
                              color={
                                user.role === "admin" ? "warning" : "success"
                              }
                              disabled={
                                updatingUserId !== null || isCurrentUser
                              }
                              onClick={() => handleRoleChange(user)}
                            >
                              {updatingUserId === user._id ? (
                                <CircularProgress size={18} color="inherit" />
                              ) : user.role === "admin" ? (
                                "Demote"
                              ) : (
                                "Promote"
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            )}
          </TableContainer>
        </Box>

        {/* Task Management */}
        <Box>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", sm: "center" }}
            spacing={2}
            sx={{ mb: 2 }}
          >
            <Box>
              <Typography variant="h5" fontWeight="bold">
                Task Management
              </Typography>

              <Typography color="text.secondary">
                Review submitted tasks or assign new tasks to users.
              </Typography>
            </Box>
          </Stack>

          {tasksError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {tasksError}
            </Alert>
          )}

          <TableContainer component={Paper}>
            {tasksLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Task</strong></TableCell>
                    <TableCell><strong>Owner</strong></TableCell>
                    <TableCell><strong>Progress</strong></TableCell>
                    <TableCell><strong>Priority</strong></TableCell>
                    <TableCell><strong>Approval</strong></TableCell>
                    <TableCell><strong>Rejection Reason</strong></TableCell>
                    <TableCell align="center">
                      <strong>Actions</strong>
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {tasks.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        No tasks found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    tasks.map((task) => {
                      const approvalStatus = task.approvalStatus || "pending";

                      return (
                        <TableRow key={task._id}>
                          <TableCell>
                            <Typography fontWeight="bold">
                              {task.title}
                            </Typography>

                            <Typography
                              variant="body2"
                              color="text.secondary"
                            >
                              {task.description}
                            </Typography>

                            <AttachmentList
                              taskId={task._id}
                              attachments={task.attachments}
                            />
                          </TableCell>

                          <TableCell>
                            {task.user?.name || "Unknown user"}
                            <Typography
                              variant="body2"
                              color="text.secondary"
                            >
                              {task.user?.email || ""}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            <Chip size="small" label={task.status} />
                          </TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              label={task.priority}
                              color={
                                task.priority === "high"
                                  ? "error"
                                  : task.priority === "medium"
                                  ? "warning"
                                  : "success"
                              }
                            />
                          </TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              label={approvalStatus}
                              color={getApprovalColor(approvalStatus)}
                            />
                          </TableCell>

                          <TableCell>
                            {task.rejectionReason || "—"}
                          </TableCell>

                          <TableCell align="center">
                            <Stack
                              direction="row"
                              spacing={1}
                              justifyContent="center"
                              flexWrap="wrap"
                            >
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => handleViewQuestions(task)}
                                disabled={updatingTaskId === task._id}
                              >
                                View Questions
                              </Button>

                              <Button
                                size="small"
                                variant="contained"
                                color="success"
                                disabled={
                                  updatingTaskId !== null ||
                                  approvalStatus === "approved"
                                }
                                onClick={() => openApproveDialog(task)}
                              >
                                {updatingTaskId === task._id ? (
                                  <CircularProgress size={16} color="inherit" />
                                ) : (
                                  "Approve"
                                )}
                              </Button>

                              <Button
                                size="small"
                                variant="contained"
                                color="error"
                                disabled={
                                  updatingTaskId !== null ||
                                  approvalStatus === "rejected"
                                }
                                onClick={() => openRejectDialog(task)}
                              >
                                Reject
                              </Button>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            )}
          </TableContainer>
        </Box>
      </Container>

      <AssignTaskDialog
        open={assignDialogOpen}
        onClose={() => setAssignDialogOpen(false)}
        users={users}
        onAssigned={handleTaskAssigned}
      />

      {/* Add User Dialog */}
      <AddUserDialog
        open={addUserDialogOpen}
        onClose={() => setAddUserDialogOpen(false)}
        onAdded={handleUserAdded}
      />


      <Dialog
        open={openEvaluationDialog}
        onClose={() => setOpenEvaluationDialog(false)}
        fullWidth
        maxWidth="xl"
      >
        <DialogTitle>Assessment Evaluation</DialogTitle>

        <DialogContent dividers>
          <AdminAssessmentEvaluation 
           key={selectedEvaluationAttemptId}
           initialAttemptId={selectedEvaluationAttemptId}/>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setOpenEvaluationDialog(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      
      <Dialog
        open={approveDialogOpen}
        onClose={closeApproveDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Approve Task</DialogTitle>

        <DialogContent>
          {actionError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {actionError}
            </Alert>
          )}

          <Typography>
            Are you sure you want to approve{" "}
            <strong>{selectedTask?.title}</strong>? The user will be able to
            proceed with this task after approval.
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={closeApproveDialog}
            disabled={updatingTaskId !== null}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="success"
            onClick={() =>
              selectedTask &&
              handleTaskApproval(selectedTask, "approved")
            }
            disabled={updatingTaskId !== null || !selectedTask}
          >
            {updatingTaskId === selectedTask?._id ? (
              <CircularProgress size={18} color="inherit" />
            ) : (
              "Confirm Approval"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={rejectDialogOpen}
        onClose={() => {
          if (updatingTaskId === null) {
            setRejectDialogOpen(false);
            setSelectedTask(null);
            setRejectionReason("");
          }
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Reject Task</DialogTitle>

        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            Please provide a reason for rejecting:{" "}
            <strong>{selectedTask?.title}</strong>
          </Typography>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Rejection reason"
            placeholder="Explain why this task is rejected..."
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
          />
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => {
              setRejectDialogOpen(false);
              setSelectedTask(null);
              setRejectionReason("");
              setActionError("");
            }}
            disabled={updatingTaskId !== null}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleRejectSubmit}
            disabled={
              updatingTaskId !== null || !rejectionReason.trim()
            }
          >
            {updatingTaskId !== null ? (
              <CircularProgress size={18} color="inherit" />
            ) : (
              "Confirm Rejection"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={questionsDialogOpen}
        onClose={handleCloseQuestions}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          Review Answers - {selectedTaskTitle}
        </DialogTitle>

        <DialogContent dividers>
          {questionsLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress />
            </Box>
          ) : questionsError ? (
            <Alert severity="error">{questionsError}</Alert>
          ) : (
            <>
              {evaluationError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {evaluationError}
                </Alert>
              )}

              {evaluationSuccess && (
                <Alert severity="success" sx={{ mb: 2 }}>
                  {evaluationSuccess}
                </Alert>
              )}

              {viewQuestions.length === 0 ? (
                <Typography color="text.secondary">
                  No questions have been added to this task.
                </Typography>
              ) : (
                <>
                  {/* Submission Selection */}
                  <Typography variant="h6" fontWeight="bold" sx={{ mb: 1 }}>
                    Student Submissions
                  </Typography>

                  {submissions.length === 0 ? (
                    <Alert severity="info" sx={{ mb: 3 }}>
                      No user has submitted answers for this task yet.
                    </Alert>
                  ) : (
                    <>
                      <Select
                        fullWidth
                        value={selectedSubmission?._id || ""}
                        onChange={(e) => {
                          const submission = submissions.find(
                            (item) => item._id === e.target.value
                          );

                          setSelectedSubmission(submission || null);
                          setMarksInputs({});
                          setEvaluationError("");
                          setEvaluationSuccess("");
                        }}
                        sx={{ mb: 2 }}
                      >
                        {submissions.map((submission) => (
                          <MenuItem
                            key={submission._id}
                            value={submission._id}
                          >
                            {submission.user?.name || "Unknown User"} (
                            {submission.user?.email || "No email"})
                          </MenuItem>
                        ))}
                      </Select>

                      {selectedSubmission && (
                        <Paper
                          variant="outlined"
                          sx={{ p: 2, mb: 3 }}
                        >
                          <Typography fontWeight="bold">
                            Student: {selectedSubmission.user?.name || "Unknown"}
                          </Typography>

                          <Typography variant="body2" color="text.secondary">
                            {selectedSubmission.user?.email || ""}
                          </Typography>

                          <Stack
                            direction="row"
                            spacing={1}
                            alignItems="center"
                            sx={{ mt: 1 }}
                          >
                            <Chip
                              size="small"
                              label={selectedSubmission.status}
                              color={
                                selectedSubmission.status === "evaluated"
                                  ? "success"
                                  : "warning"
                              }
                            />

                            <Typography variant="body2" fontWeight="bold">
                              Score:{" "}
                              {selectedSubmission.totalMarksObtained ?? 0} /{" "}
                              {selectedSubmission.totalMarks ?? 0}
                            </Typography>
                          </Stack>
                        </Paper>
                      )}
                    </>
                  )}

                  {/* Questions and Answers */}
                  <Divider sx={{ mb: 2 }} />

                  <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
                    Questions and Evaluation
                  </Typography>

                  <Stack spacing={3}>
                    {viewQuestions.map((item, index) => {
                      const submittedAnswer =
                        selectedSubmission?.answers?.find((answer) => {
                          const questionId =
                            answer.question?._id || answer.question;

                          return String(questionId) === String(item._id);
                        });

                      const isMcq = item.questionType === "mcq";

                      return (
                        <Paper
                          key={item._id}
                          variant="outlined"
                          sx={{ p: 2 }}
                        >
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                            flexWrap="wrap"
                            gap={1}
                          >
                            <Typography fontWeight="bold">
                              {index + 1}. {item.question}
                            </Typography>

                            <Chip
                              size="small"
                              label={isMcq ? "MCQ" : "Text Question"}
                            />
                          </Stack>

                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 1, mb: 2 }}
                          >
                            Maximum Marks:{" "}
                            {submittedAnswer?.maxMarks ??
                              item.weightage ??
                              "Not assigned"}
                          </Typography>

                          {/* MCQ Options */}
                          {isMcq && (
                            <Stack spacing={0.5} sx={{ mb: 2 }}>
                              {(item.options || []).map((option, optionIndex) => (
                                <Typography
                                  key={optionIndex}
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  {String.fromCharCode(65 + optionIndex)}. {option}
                                </Typography>
                              ))}
                            </Stack>
                          )}

                          {!selectedSubmission ? (
                            <Alert severity="info">
                              No submission selected.
                            </Alert>
                          ) : !submittedAnswer ? (
                            <Alert severity="warning">
                              The user has not submitted an answer to this question.
                            </Alert>
                          ) : (
                            <>
                              <Divider sx={{ my: 2 }} />

                              <Typography fontWeight="bold" sx={{ mb: 1 }}>
                                Student's Answer
                              </Typography>

                              <Paper
                                variant="outlined"
                                sx={{
                                  p: 2,
                                  backgroundColor: "action.hover",
                                  mb: 2,
                                }}
                              >
                                <Typography sx={{ whiteSpace: "pre-wrap" }}>
                                  {submittedAnswer.answer}
                                </Typography>
                              </Paper>

                              {/* MCQ Automatic Evaluation */}
                              {isMcq && (
                                <Box>
                                  <Chip
                                    label={
                                      submittedAnswer.isCorrect
                                        ? "Correct Answer"
                                        : "Incorrect Answer"
                                    }
                                    color={
                                      submittedAnswer.isCorrect
                                        ? "success"
                                        : "error"
                                    }
                                    sx={{ mb: 1 }}
                                  />

                                  <Typography variant="body2">
                                    Correct Option:{" "}
                                    <strong>
                                      {submittedAnswer.question?.correctAnswer ||
                                        "Not available"}
                                    </strong>
                                  </Typography>

                                  <Typography variant="body2" sx={{ mt: 1 }}>
                                    Marks Obtained:{" "}
                                    <strong>
                                      {submittedAnswer.marksObtained ?? 0} /{" "}
                                      {submittedAnswer.maxMarks}
                                    </strong>
                                  </Typography>
                                </Box>
                              )}

                              {!isMcq && (
                                <Box>
                                  {submittedAnswer.evaluationStatus ===
                                  "evaluated" ? (
                                    <Box>
                                      <Chip
                                        label="Evaluated"
                                        color="success"
                                        sx={{ mb: 1 }}
                                      />

                                      <Typography>
                                        Marks Obtained:{" "}
                                        <strong>
                                          {submittedAnswer.marksObtained} /{" "}
                                          {submittedAnswer.maxMarks}
                                        </strong>
                                      </Typography>

                                      {submittedAnswer.evaluatedBy?.name && (
                                        <Typography
                                          variant="body2"
                                          color="text.secondary"
                                        >
                                          Evaluated by:{" "}
                                          {submittedAnswer.evaluatedBy.name}
                                        </Typography>
                                      )}
                                    </Box>
                                  ) : (
                                    <Box>
                                      <Chip
                                        label="Pending Evaluation"
                                        color="warning"
                                        sx={{ mb: 2 }}
                                      />

                                      <TextField
                                        fullWidth
                                        type="number"
                                        label={`Enter marks (0 - ${submittedAnswer.maxMarks})`}
                                        value={
                                          marksInputs[submittedAnswer._id] ?? ""
                                        }
                                        onChange={(e) =>
                                          setMarksInputs((previous) => ({
                                            ...previous,
                                            [submittedAnswer._id]: e.target.value,
                                          }))
                                        }
                                        inputProps={{
                                          min: 0,
                                          max: submittedAnswer.maxMarks,
                                          step: 0.5,
                                        }}
                                        sx={{ mb: 2 }}
                                      />

                                      <Button
                                        variant="contained"
                                        color="primary"
                                        disabled={
                                          savingAnswerId !== null ||
                                          marksInputs[submittedAnswer._id] ===
                                            undefined ||
                                          marksInputs[submittedAnswer._id] === ""
                                        }
                                        onClick={() =>
                                          handleEvaluateAnswer(submittedAnswer)
                                        }
                                      >
                                        {savingAnswerId === submittedAnswer._id ? (
                                          <CircularProgress
                                            size={20}
                                            color="inherit"
                                          />
                                        ) : (
                                          "Save Evaluation"
                                        )}
                                      </Button>
                                    </Box>
                                  )}
                                </Box>
                              )}
                            </>
                          )}
                        </Paper>
                      );
                    })}
                  </Stack>
                </>
              )}
            </>
          )}
        </DialogContent>

        <DialogActions>
          <Button
            onClick={handleCloseQuestions}
            disabled={questionsLoading || savingAnswerId !== null}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default AdminDashboard;
