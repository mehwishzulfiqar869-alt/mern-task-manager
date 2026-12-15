
import { useState } from "react";
import {
  Box,
  TextField,
  Button,
  Typography,
  MenuItem,
  Alert,
  CircularProgress,
} from "@mui/material";

import { useAddAssessmentQuestionMutation } from "../app/assessmentApi";

const AddAssessmentQuestion = ({ assessmentId, onSuccess }) => {
  const [question, setQuestion] = useState("");
  const [questionType, setQuestionType] = useState("mcq");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [weightage, setWeightage] = useState("");

  const [success, setSuccess] = useState("");

  const [addAssessmentQuestion, { isLoading, error }] =
    useAddAssessmentQuestionMutation();

  const handleOptionChange = (index, value) => {
    const updatedOptions = [...options];
    updatedOptions[index] = value;
    setOptions(updatedOptions);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess("");

    const questionData = {
      question,
      questionType,
      weightage: Number(weightage),
    };

    if (questionType === "mcq") {
      const cleanOptions = options.map((option) => option.trim());

      if (
        cleanOptions.some((option) => !option) ||
        new Set(cleanOptions).size !== cleanOptions.length
      ) {
        return;
      }

      if (!cleanOptions.includes(correctAnswer.trim())) {
        return;
      }

      questionData.options = cleanOptions;
      questionData.correctAnswer = correctAnswer.trim();
    }

    try {
      await addAssessmentQuestion({
        assessmentId,
        ...questionData,
      }).unwrap();

      setSuccess("Question added successfully!");

      setQuestion("");
      setQuestionType("mcq");
      setOptions(["", "", "", ""]);
      setCorrectAnswer("");
      setWeightage("");

      onSuccess?.();
    } catch (err) {
      console.error("Failed to add question:", err);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Typography variant="h6" mb={2}>
        Add Assessment Question
      </Typography>

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error.data?.message || "Failed to add question."}
        </Alert>
      )}

      <TextField
        fullWidth
        label="Question"
        multiline
        rows={3}
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        required
        sx={{ mb: 2 }}
      />

      <TextField
        select
        fullWidth
        label="Question Type"
        value={questionType}
        onChange={(e) => setQuestionType(e.target.value)}
        sx={{ mb: 2 }}
      >
        <MenuItem value="mcq">Multiple Choice (MCQ)</MenuItem>
        <MenuItem value="text">Text Answer</MenuItem>
      </TextField>

      {questionType === "mcq" && (
        <>
          <Typography fontWeight="bold" mb={1}>
            Options
          </Typography>

          {options.map((option, index) => (
            <TextField
              key={index}
              fullWidth
              label={`Option ${index + 1}`}
              value={option}
              onChange={(e) =>
                handleOptionChange(index, e.target.value)
              }
              required
              sx={{ mb: 2 }}
            />
          ))}

          <TextField
            select
            fullWidth
            label="Correct Answer"
            value={correctAnswer}
            onChange={(e) => setCorrectAnswer(e.target.value)}
            required
            sx={{ mb: 2 }}
          >
            {options
              .filter((option) => option.trim())
              .map((option, index) => (
                <MenuItem key={index} value={option.trim()}>
                  {option}
                </MenuItem>
              ))}
          </TextField>
        </>
      )}

      <TextField
        fullWidth
        type="number"
        label="Weightage (Marks)"
        value={weightage}
        onChange={(e) => setWeightage(e.target.value)}
        inputProps={{ min: 0.01, step: 0.01 }}
        required
        sx={{ mb: 3 }}
      />

      <Button
        type="submit"
        variant="contained"
        fullWidth
        disabled={isLoading || !assessmentId}
      >
        {isLoading ? (
          <CircularProgress size={24} color="inherit" />
        ) : (
          "Add Question"
        )}
      </Button>
    </Box>
  );
};

export default AddAssessmentQuestion;
