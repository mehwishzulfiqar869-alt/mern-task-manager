
import { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Button,
  Stack,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from "@mui/material";

import DeleteTwoToneIcon from "@mui/icons-material/DeleteTwoTone";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

import {
  useGetAssessmentsQuery,
  useGetAssessmentQuestionsQuery,
  useUpdateAssessmentQuestionMutation,
  useDeleteAssessmentQuestionMutation,
  useUpdateAssessmentStatusMutation,
  useDeleteAssessmentMutation,
  useImportMcqCsvMutation,
} from "../app/assessmentApi";

import AddAssessmentQuestion from "./AddAssessmentQuestion";

const AssessmentQuestionManager = () => {
  const [selectedAssessmentId, setSelectedAssessmentId] = useState("");
  const [editing, setEditing] = useState(null);
  const [actionError, setActionError] = useState("");
  const [csvSuccess, setCsvSuccess] = useState("");

  const {
    data,
    isLoading,
    isError,
  } = useGetAssessmentsQuery();

  const assessments = data?.assessments || [];

  const selectedAssessment = assessments.find(
    (assessment) => assessment._id === selectedAssessmentId
  );

  const { data: questionData } = useGetAssessmentQuestionsQuery(
    selectedAssessmentId,
    { skip: !selectedAssessmentId }
  );

  const [updateQuestion, updateState] =
    useUpdateAssessmentQuestionMutation();

  const [deleteQuestion] = useDeleteAssessmentQuestionMutation();

  const [updateStatus, statusState] =
    useUpdateAssessmentStatusMutation();

  const [deleteAssessment] = useDeleteAssessmentMutation();

  const [importCsv, importCsvState] =
    useImportMcqCsvMutation();

  const questions = questionData?.questions || [];

  const saveQuestion = async (event) => {
    event.preventDefault();

    try {
      await updateQuestion({
        assessmentId: selectedAssessmentId,
        questionId: editing._id,
        ...editing,
        weightage: Number(editing.weightage),
      }).unwrap();

      setEditing(null);
      setActionError("");
    } catch (err) {
      setActionError(
        err.data?.message || "Could not update question."
      );
    }
  };

 
  const downloadCsvTemplate = () => {
    const content = [
      "question,option1,option2,option3,option4,correctAnswer,weightage",
      '"What is 2 + 2?",3,4,5,6,4,2',
      '"Explain HTML.",,,,,,5',
      '"Which is the largest planet?",Earth,Jupiter,Mars,Venus,Jupiter,2',
      '"Explain CSS.",,,,,,3',
    ].join("\n");

    const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8" } );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "assessment-questions-template.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const handleCsvImport = async (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || !selectedAssessmentId) return;

    setCsvSuccess("");
    setActionError("");

    try {
      const result = await importCsv({
        assessmentId: selectedAssessmentId,
        file,
      }).unwrap();

      setCsvSuccess(
        `${result.importedCount} questions imported successfully. ` +
        `MCQs: ${result.mcqCount}, Text questions: ${result.textCount}. ` +
        `Total marks: ${result.totalMarks}.`
      );
    } catch (error) {
      setActionError(
        error.data?.message || "Could not import the CSV file."
      );
    }
  };

  if (isLoading) {
    return <CircularProgress />;
  }

  if (isError) {
    return (
      <Alert severity="error">
        Failed to load assessments.
      </Alert>
    );
  }

  return (
    <Paper sx={{ p: 3, mt: 3 }}>
      <Typography variant="h5" fontWeight="bold" mb={3}>
        Assessment Questions
      </Typography>

      {assessments.length === 0 ? (
        <Alert severity="info">
          No assessments found. Create an assessment first.
        </Alert>
      ) : (
        <>
          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel>Select Assessment</InputLabel>

            <Select
              value={selectedAssessmentId}
              label="Select Assessment"
              onChange={(e) => {
                setSelectedAssessmentId(e.target.value);
                setActionError("");
                setCsvSuccess("");
              }}
            >
              {assessments.map((assessment) => (
                <MenuItem key={assessment._id} value={assessment._id} >
                {assessment.title}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {selectedAssessment && (
            <Box>
              <Typography variant="subtitle1" mb={2}>
                Selected: {selectedAssessment.title}
              </Typography>

              <Typography color="text.secondary" mb={2}>
                Total Marks: {selectedAssessment.totalMarks}
              </Typography>

              <Stack
                direction="row"spacing={1}alignItems="center"mb={2} >
                <Chip
                  label={selectedAssessment.status}
                  color={selectedAssessment.status === "published"? "success"
                      : selectedAssessment.status === "closed"? "default": "warning"} />
                {selectedAssessment.status !== "published" && (
                  <Button
                    disabled={statusState.isLoading ||questions.length === 0}
                    onClick={async () => {
                      try {
                        await updateStatus({
                          assessmentId: selectedAssessment._id,status: "published",}).unwrap();

                        setActionError("");
                      } catch (err) {
                        setActionError(
                          err.data?.message ||
                          "Could not publish assessment."
                        );
                      }
                    }}
                  >
                    Publish
                  </Button>
                )}

                {selectedAssessment.status === "published" && (
                  <Button
                    color="warning"
                    disabled={statusState.isLoading}
                    onClick={() =>
                      updateStatus({
                        assessmentId: selectedAssessment._id,
                        status: "closed",
                      })
                    }
                  >
                    Close assessment
                  </Button>
                )}

                {selectedAssessment.status === "closed" && (
                  <Button
                    disabled={statusState.isLoading}
                    onClick={() =>
                      updateStatus({
                        assessmentId: selectedAssessment._id,
                        status: "published",
                      })
                    }
                  >
                    Reopen
                  </Button>
                )}

                {selectedAssessment.status === "draft" && (
                  <Button
                    color="error"
                    onClick={async () => {
                      if (
                        window.confirm(
                          "Delete this draft assessment and its questions?"
                        )
                      ) {
                        await deleteAssessment(selectedAssessment._id);
                        setSelectedAssessmentId("");
                      }
                    }}
                  >
                    Delete assessment
                  </Button>
                )}
              </Stack>

              {actionError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {actionError}
                </Alert>
              )}

              {csvSuccess && (
                <Alert severity="success" sx={{ mb: 2 }}>
                  {csvSuccess}
                </Alert>
              )}

              <Box
                sx={{
                  mb: 3,
                  p: 2,
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 1,
                }}
              >
                <Typography variant="h6" mb={2}>
                  Assessment Questions (CSV)
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  mb={2}
                >
                  Upload MCQ questions, text questions, or both
                  
                </Typography>

                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                >
                  {selectedAssessment.status === "draft" && (
                    <Button
                      component="label"
                      variant="contained"
                      disabled={importCsvState.isLoading}
                    >
                      {importCsvState.isLoading
                        ? "Importing…"
                        : "Choose CSV"}

                      <input
                        hidden
                        type="file"
                        accept=".csv,text/csv"
                        onChange={handleCsvImport}
                      />
                    </Button>
                  )}

                  <Button
                    variant="outlined"
                    onClick={downloadCsvTemplate}
                  >
                    Download Template
                  </Button>
                </Stack>
              </Box>

              <Accordion
                disableGutters
                elevation={0}
                sx={{
                  mb: 3,
                  border: "1px solid",
                  borderColor: "divider",
                  "&:before": { display: "none" },
                }}
              >
                <AccordionSummary
                  expandIcon={<ExpandMoreIcon />}
                >
                  <Typography variant="h6">
                    Manage questions ({questions.length})
                  </Typography>
                </AccordionSummary>

                <AccordionDetails>
                  {questions.length > 0 ? (
                    <Stack
                      spacing={1}
                      mb={
                        selectedAssessment.status === "draft"
                          ? 3
                          : 0
                      }
                    >
                      {questions.map((item, index) => (
                        <Box
                          key={item._id}
                          sx={{
                            p: 1.5,
                            border: "1px solid",
                            borderColor: "divider",
                            borderRadius: 1,
                          }}
                        >
                          <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1}
                          >
                            <Typography sx={{ flex: 1 }}>
                              {index + 1}. {item.question} (
                              {item.weightage} marks)
                            </Typography>

                            {selectedAssessment.status === "draft" && (
                              <>
                                <IconButton
                                  aria-label="Edit question"
                                  onClick={() =>
                                    setEditing({
                                      ...item,
                                      options: [
                                        ...(item.options || []),
                                        "",
                                        "",
                                        "",
                                        "",
                                      ].slice(0, 4),
                                    })
                                  }
                                >
                                  <EditOutlinedIcon />
                                </IconButton>

                                <IconButton
                                  aria-label="Delete question"
                                  color="error"
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        "Delete this question?"
                                      )
                                    ) {
                                      deleteQuestion({
                                        assessmentId: selectedAssessment._id,
                                        questionId: item._id,
                                      });
                                    }
                                  }}
                                >
                                  <DeleteTwoToneIcon />
                                </IconButton>
                              </>
                            )}
                          </Stack>

                          <Typography
                            variant="body2"
                            color="text.secondary"
                          >
                            {item.questionType === "mcq"
                              ? "Multiple choice"
                              : "Text answer"}
                          </Typography>
                        </Box>
                      ))}
                    </Stack>
                  ) : (
                    <Typography
                      color="text.secondary"
                      sx={{
                        mb:
                          selectedAssessment.status === "draft"
                            ? 3
                            : 0,
                      }}
                    >
                      No questions added.
                    </Typography>
                  )}

                  {selectedAssessment.status === "draft" && (
                    <AddAssessmentQuestion
                      assessmentId={selectedAssessment._id}
                    />
                  )}
                </AccordionDetails>
              </Accordion>
            </Box>
          )}
        </>
      )}

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        fullWidth
        maxWidth="sm"
      >
        <Box component="form" onSubmit={saveQuestion}>
          <DialogTitle>Edit question</DialogTitle>

          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="Question"
                multiline
                value={editing?.question || ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    question: e.target.value,
                  })
                }
                required
              />

              <TextField
                select
                label="Question type"
                value={editing?.questionType || "mcq"}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    questionType: e.target.value,
                    options:
                      e.target.value === "mcq"
                        ? editing.options
                        : [],
                    correctAnswer: "",
                  })
                }
              >
                <MenuItem value="mcq">
                  Multiple choice
                </MenuItem>
                <MenuItem value="text">
                  Text answer
                </MenuItem>
              </TextField>

              {editing?.questionType === "mcq" && (
                <>
                  {editing.options.map((option, i) => (
                    <TextField
                      key={i}
                      label={`Option ${i + 1}`}
                      value={option}
                      onChange={(e) => {
                        const options = [...editing.options];
                        options[i] = e.target.value;

                        setEditing({
                          ...editing,
                          options,
                        });
                      }}
                      required
                    />
                  ))}

                  <TextField
                    select
                    label="Correct answer"
                    value={editing.correctAnswer || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        correctAnswer: e.target.value,
                      })
                    }
                    required
                  >
                    {editing.options
                      .filter(Boolean)
                      .map((option) => (
                        <MenuItem
                          key={option}
                          value={option}
                        >
                          {option}
                        </MenuItem>
                      ))}
                  </TextField>
                </>
              )}

              <TextField
                type="number"
                label="Marks"
                value={editing?.weightage || ""}
                inputProps={{
                  min: 0.01,
                  step: 0.01,
                }}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    weightage: e.target.value,
                  })
                }
                required
              />
            </Stack>
          </DialogContent>

          <DialogActions>
            <Button onClick={() => setEditing(null)}>
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={updateState.isLoading}
            >
              Save changes
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Paper>
  );
};

export default AssessmentQuestionManager;
