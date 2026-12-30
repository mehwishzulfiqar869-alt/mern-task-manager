
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminAssessmentEvaluation from "../components/AdminAssessmentEvaluation";
import { useDispatch } from "react-redux";
import { assessmentApi } from "../app/assessmentApi";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Pagination,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import {
  useGetNotificationsQuery,
  useMarkNotificationAsReadMutation,
  useMarkAllNotificationsAsReadMutation,
} from "../app/assessmentApi";

function Notifications() {
  const navigate = useNavigate();
  const dispatch  = useDispatch();


  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const [openEvaluationDialog , setOpenEvaluationDialog] = useState(false);
  const [selectedEvaluationAttemptId , setSelectedEvaluationAttemptId] = useState("");

  const limit = 10;

  const {
    data,
    isLoading,
    isError,
  } = useGetNotificationsQuery({ page, limit, filter });

  const [markNotificationAsRead] =
    useMarkNotificationAsReadMutation();

  const [markAllNotificationsAsRead] =
    useMarkAllNotificationsAsReadMutation();

  const notifications = data?.notifications || [];
  const pagination = data?.pagination;

  const handleFilterChange = (event, newFilter) => {
    if (!newFilter) return;

    setFilter(newFilter);
    setPage(1);
  };

  const handleMarkAsRead = async (id) => {
    try {
      await markNotificationAsRead(id).unwrap();
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead().unwrap();
    } catch (error) {
      console.error("Failed to mark all the notifications as read:", error);
    }
  };
  const handleNotificationClick = async (notification) => {
  try {
    if (!notification.isRead) {
      await markNotificationAsRead(notification._id).unwrap();
    }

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

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 5 }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 3 }}
      >
        <Button
          onClick={() => navigate("/admin")}
          sx={{ minWidth: "auto" }}
        >
         <ArrowBackIcon />
        </Button>

        <Typography variant="h4" fontWeight="bold">
          Notifications
        </Typography>

        
      </Stack>

      <Paper sx={{ p: 3 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={2}
          sx={{ mb: 3 }}
        >
          <ToggleButtonGroup
            value={filter}
            exclusive
            onChange={handleFilterChange}
            size="small"
          >
            <ToggleButton value="all">All</ToggleButton>
            <ToggleButton value="read">Read</ToggleButton>
            <ToggleButton value="unread">Unread</ToggleButton>
          </ToggleButtonGroup>

          <Button
            variant="contained"
            size="small"
            onClick={handleMarkAllAsRead}
            disabled={filter === "read" || data?.pagination?.totalNotifications === 0}
          >
            Mark All as Read
          </Button>
        </Stack>

        {isLoading ? (
          <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
            <CircularProgress />
          </Box>
        ) : isError ? (
          <Alert severity="error">
            Failed to load notifications.
          </Alert>
        ) : notifications.length === 0 ? (
          <Alert severity="info">
            No notifications found.
          </Alert>
        ) : (
          <Stack spacing={2}>
            {notifications.map((notification) => (
              <Box
                key={notification._id}
                onClick={() => handleNotificationClick(notification)}
                sx={{
                    cursor: "pointer", p: 1,borderRadius: 1,"&:hover": {
                    backgroundColor: "action.hover",
                    },
                }}
                >
                <Stack direction={{ xs: "column", sm: "row" }} justifyContent ="space-between"
                  alignItems={{ xs: "flex-start", sm: "center" }} spacing={2}
                >
                  <Box sx={{ flex: 1 }}>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}
                    >
                      <Typography fontWeight="bold">
                        {notification.title}
                      </Typography>

                      <Chip
                        size="small"
                        label={notification.isRead ? "Read" : "Unread"}
                        color={notification.isRead ? "default" : "primary"}
                      />
                    </Stack>

                    <Typography color="text.secondary">
                      {notification.message}
                    </Typography>

                    <Typography variant="caption" color="text.secondary"
                    >
                      {notification.createdAt
                        ? new Date(notification.createdAt).toLocaleString()
                        : ""}
                    </Typography>
                  </Box>

                  {!notification.isRead && (
                    <Button
                size="small"
                      variant="outlined"
                      onClick={() =>
                        handleMarkAsRead(notification._id)
                      }
                    >
                      Mark as Read
                    </Button>
                  )}
                </Stack>

                <Divider sx={{ mt: 2 }} />
              </Box>
            ))}
          </Stack>
        )}

        {!isLoading && !isError && pagination && (
          <Stack
            spacing={2}
            alignItems="center"
            sx={{ mt: 3 }}
          >
            <Typography variant="body2" color="text.secondary">
              Showing {pagination.totalNotifications === 0
                ? 0
                : (page - 1) * limit + 1}
              {" - "}
              {Math.min(
                page * limit,
                pagination.totalNotifications
              )}
              {" of "}
              {pagination.totalNotifications} notifications
            </Typography>

            <Pagination
              count={Math.max(pagination.totalPages, 1)}
              page={page}
              onChange={(event, value) => setPage(value)}
              color="primary"
              shape="rounded"
            />
          </Stack>
        )}
      </Paper>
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
      initialAttemptId={selectedEvaluationAttemptId}
    />
  </DialogContent>

  <DialogActions>
    <Button onClick={() => setOpenEvaluationDialog(false)}>
      Close
    </Button>
  </DialogActions>
</Dialog>

    </Container>
  );
}

export default Notifications;

