
import { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
} from "@mui/material";

import { useCreateAssessmentMutation } from "../app/assessmentApi";

const CreateAssessment = () => {
  const [formData, setFormData] = useState({
    title: "",
    instructions: "",
    duration: "30",
    maxAttempts: "1",
    totalMarks: "0",
  });
  const [success, setSuccess] = useState("");

  const [createAssessment, { isLoading, error }] =useCreateAssessmentMutation();

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess("");

    try {
      await createAssessment({
        ...formData,
        duration: Number(formData.duration),
        maxAttempts: Number(formData.maxAttempts),
        totalMarks: Number(formData.totalMarks),
      }).unwrap();

      setSuccess("Assessment created successfully!");

      setFormData({
        title: "",
        instructions: "",
        duration: "30",
        maxAttempts: "1",
        totalMarks: "0",
      });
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

        <TextField fullWidth label="Maximum attempts per user" name="maxAttempts" type="number" value={formData.maxAttempts} onChange={handleChange} required inputProps={{ min: 1, step: 1 }} sx={{ mb: 2 }} />
        <TextField fullWidth label="Total marks" name="totalMarks" type="number" value={formData.totalMarks} onChange={handleChange} required inputProps={{ min: 0, step: 0.5 }} sx={{ mb: 2 }} />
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

        <Button
          type="submit"
          variant="contained"
          fullWidth
          disabled={isLoading}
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
