
import {
  Box,
  Button,
  TextField,
  MenuItem,
  IconButton,
  Typography,
  Radio,
  RadioGroup,
  FormControlLabel,
} from "@mui/material";

import DeleteIcon from "@mui/icons-material/Delete";

const QuestionManager = ({ questions, setQuestions, isAdmin = false }) => {

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        question: "",
        questionType: "mcq",
        options: ["", ""],
        correctAnswer: "",
        ...(isAdmin && { weightage: "" }),
      },
    ]);
  };

  const removeQuestion = (index) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const updateQuestion = (index, field, value) => {
    const updatedQuestions = [...questions];

    updatedQuestions[index] = {
      ...updatedQuestions[index],
      [field]: value,
    };

    setQuestions(updatedQuestions);
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    const updatedQuestions = [...questions];
    const currentQuestion = updatedQuestions[questionIndex];

    const updatedOptions = [...currentQuestion.options];
    const oldOption = updatedOptions[optionIndex];

    updatedOptions[optionIndex] = value;

    updatedQuestions[questionIndex] = {
      ...currentQuestion,
      options: updatedOptions,
      correctAnswer:
        currentQuestion.correctAnswer === oldOption
          ? value
          : currentQuestion.correctAnswer,
    };

    setQuestions(updatedQuestions);
  };

  const addOption = (questionIndex) => {
    const updatedQuestions = [...questions];

    updatedQuestions[questionIndex] = {
      ...updatedQuestions[questionIndex],
      options: [...updatedQuestions[questionIndex].options, ""],
    };

    setQuestions(updatedQuestions);
  };

  const removeOption = (questionIndex, optionIndex) => {
    const updatedQuestions = [...questions];
    const currentQuestion = updatedQuestions[questionIndex];

    const removedOption = currentQuestion.options[optionIndex];

    updatedQuestions[questionIndex] = {
      ...currentQuestion,
      options: currentQuestion.options.filter(
        (_, i) => i !== optionIndex
      ),
      correctAnswer:
        currentQuestion.correctAnswer === removedOption
          ? ""
          : currentQuestion.correctAnswer,
    };

    setQuestions(updatedQuestions);
  };

  const changeQuestionType = (index, type) => {
    const updatedQuestions = [...questions];

    updatedQuestions[index] = {
      ...updatedQuestions[index],
      questionType: type,
      options: type === "mcq" ? ["", ""] : [],
      correctAnswer: "",
    };

    setQuestions(updatedQuestions);
  };

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h6" gutterBottom>
        Task Questions
      </Typography>

      {questions.map((question, index) => (
        <Box
          key={index}
          sx={{
            border: "1px solid #ddd",
            borderRadius: 2,
            p: 2,
            mb: 2,
          }}
        >
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography variant="subtitle1">
              Question {index + 1}
            </Typography>

            <IconButton
              color="error"
              onClick={() => removeQuestion(index)}
            >
              <DeleteIcon />
            </IconButton>
          </Box>

          <TextField
            fullWidth
            label="Enter question"
            value={question.question}
            onChange={(e) =>
              updateQuestion(index, "question", e.target.value)
            }
            margin="normal"
          />

          <TextField
            select
            fullWidth
            label="Question Type"
            value={question.questionType}
            onChange={(e) =>
              changeQuestionType(index, e.target.value)
            }
            margin="normal"
          >
            <MenuItem value="mcq">Multiple Choice (MCQ)</MenuItem>
            <MenuItem value="text">Text Answer</MenuItem>
          </TextField>

          {isAdmin && (
            <TextField
              fullWidth
              type="number"
              label="Weightage (Marks)"
              value={question.weightage ?? ""}
              onChange={(e) =>
                updateQuestion(index, "weightage", e.target.value)
              }
              inputProps={{ min: 0.01, step: 0.01 }}
              margin="normal"
              helperText="Enter the maximum marks for this question."
            />
          )}

          {question.questionType === "mcq" && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2">
                Options (Select the correct answer)
              </Typography>

              <RadioGroup
                value={question.correctAnswer}
                onChange={(e) =>
                  updateQuestion(index, "correctAnswer", e.target.value)
                }
              >
                {question.options.map((option, optionIndex) => (
                  <Box
                    key={optionIndex}
                    display="flex"
                    alignItems="center"
                    gap={1}
                  >
                    <FormControlLabel
                      value={option}
                      control={<Radio />}
                      label=""
                    />

                    <TextField
                      fullWidth
                      size="small"
                      label={`Option ${optionIndex + 1}`}
                      value={option}
                      onChange={(e) =>
                        updateOption(index, optionIndex, e.target.value)
                      }
                    />

                    <IconButton
                      color="error"
                      disabled={question.options.length <= 2}
                      onClick={() =>
                        removeOption(index, optionIndex)
                      }
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                ))}
              </RadioGroup>

              <Button
                size="small"
                onClick={() => addOption(index)}
                sx={{ mt: 1 }}
              >
                Add Option
              </Button>
            </Box>
          )}
        </Box>
      ))}

      <Button variant="outlined" onClick={addQuestion}>
        + Add Question
      </Button>
    </Box>
  );
};

export default QuestionManager;
