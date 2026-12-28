
import { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  FormControl,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  FormGroup,
  Checkbox,
  Divider,
} from "@mui/material";

import {
  useCreateAssessmentMutation,
  useGetAdminUsersQuery,
} from "../app/assessmentApi";

const CreateAssessment = ({ onCreated }) => {
  const [formData, setFormData] = useState({
    title: "",
    instructions: "",
    duration: "30",
    maxAttempts: "1",
    totalMarks: "0",
  });

  const [assignmentType, setAssignmentType] = useState("all");
  const [assignedUsers, setAssignedUsers] = useState([]);
  const [success, setSuccess] = useState("");

  const [createAssessment, { isLoading, error }] =
    useCreateAssessmentMutation();

  const {
    data: usersData,
    isLoading: usersLoading,
    error: usersError,
  } = useGetAdminUsersQuery();

  const users = (usersData?.users || []).filter(
    (user) => user.role === "user"
  );

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleUserChange = (userId) => {
    setAssignedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = (e) => {
    setAssignedUsers(
      e.target.checked ? users.map((user) => user._id) : []
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess("");

    if (assignmentType === "selected" && assignedUsers.length === 0) {
      return;
    }

    try {
      await createAssessment({
        ...formData,
        duration: Number(formData.duration),
        maxAttempts: Number(formData.maxAttempts),
        totalMarks: Number(formData.totalMarks),
        assignmentType,
        assignedUsers:
          assignmentType === "selected" ? assignedUsers : [],
      }).unwrap();

      setSuccess("Assessment created successfully!");

      setFormData({
        title: "",
        instructions: "",
        duration: "30",
        maxAttempts: "1",
        totalMarks: "0",
      });

      setAssignmentType("all");
      setAssignedUsers([]);

      // Notify parent to close the modal
      onCreated?.();
    } catch (err) {
      console.error("Assessment creation failed:", err);
    }
  };

  return (
    <Paper sx={{ p: 3, maxWidth: 600, mx: "auto", mt: 3 }}>
      <Typography variant="h5" fontWeight="bold" mb={3}>
        Create Assessment
      </Typography>

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error.data?.message || "Failed to create assessment."}
        </Alert>
      )}

      <Box component="form" onSubmit={handleSubmit}>
        <TextField
          fullWidth
          label="Assessment Title"
          name="title"
          value={formData.title}
          onChange={handleChange}
          required
          inputProps={{ minLength: 3 }}
          sx={{ mb: 2 }}
        />

        <TextField
          fullWidth
          label="Maximum attempts per user"
          name="maxAttempts"
          type="number"
          value={formData.maxAttempts}
          onChange={handleChange}
          required
          inputProps={{ min: 1, step: 1 }}
          sx={{ mb: 2 }}
        />

        <TextField
          fullWidth
          label="Total marks"
          name="totalMarks"
          type="number"
          value={formData.totalMarks}
          onChange={handleChange}
          required
          inputProps={{ min: 0, step: 0.5 }}
          sx={{ mb: 2 }}
        />

        <TextField
          fullWidth
          label="Instructions"
          name="instructions"
          value={formData.instructions}
          onChange={handleChange}
          multiline
          rows={3}
          sx={{ mb: 2 }}
        />

        <TextField
          fullWidth
          label="Duration (minutes)"
          name="duration"
          type="number"
          value={formData.duration}
          onChange={handleChange}
          required
          inputProps={{ min: 1 }}
          sx={{ mb: 3 }}
        />

        <Divider sx={{ mb: 2 }} />

        <FormControl sx={{ mb: 2 }}>
          <FormLabel sx={{ fontWeight: "bold" }}>
            Assign Assessment To
          </FormLabel>

          <RadioGroup
            value={assignmentType}
            onChange={(e) => {
              setAssignmentType(e.target.value);
              setAssignedUsers([]);
            }}
          >
            <FormControlLabel
              value="all"
              control={<Radio />}
              label="All Users"
            />

            <FormControlLabel
              value="selected"
              control={<Radio />}
              label="Selected Users Only"
            />
          </RadioGroup>
        </FormControl>

        {assignmentType === "selected" && (
          <Box
            sx={{
              border: "1px solid #ddd",
              borderRadius: 2,
              p: 2,
              mb: 3,
              maxHeight: 250,
              overflowY: "auto",
            }}
          >
            <Typography fontWeight="bold" mb={1}>
              Select Users
            </Typography>

            {usersLoading && <CircularProgress size={24} />}

            {usersError && (
              <Alert severity="error">Failed to load users.</Alert>
            )}

            {!usersLoading && users.length === 0 && (
              <Typography color="text.secondary">
                No users available.
              </Typography>
            )}

            {users.length > 0 && (
              <FormGroup>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={
                        users.length > 0 &&
                        assignedUsers.length === users.length
                      }
                      indeterminate={
                        assignedUsers.length > 0 &&
                        assignedUsers.length < users.length
                      }
                      onChange={handleSelectAll}
                    />
                  }
                  label="Select All Users"
                />

                <Divider sx={{ my: 1 }} />

                {users.map((user) => (
                  <FormControlLabel
                    key={user._id}
                    control={
                      <Checkbox
                        checked={assignedUsers.includes(user._id)}
                        onChange={() => handleUserChange(user._id)}
                      />
                    }
                    label={`${user.name} (${user.email})`}
                  />
                ))}
              </FormGroup>
            )}

            {assignedUsers.length === 0 && (
              <Alert severity="warning" sx={{ mt: 1 }}>
                Please select at least one user.
              </Alert>
            )}
          </Box>
        )}

        <Button
          type="submit"
          variant="contained"
          fullWidth
          disabled={
            isLoading ||
            usersLoading ||
            (assignmentType === "selected" &&
              assignedUsers.length === 0)
          }
        >
          {isLoading ? (
            <CircularProgress size={24} color="inherit" />
          ) : (
            "Create Assessment"
          )}
        </Button>
      </Box>
    </Paper>
  );
};

export default CreateAssessment;
