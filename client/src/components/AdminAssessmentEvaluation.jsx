
import { useState , } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
  Chip,
} from "@mui/material";

import {
  useGetAttemptsForEvaluationQuery,
  useGetAttemptForEvaluationQuery,
  useEvaluateAssessmentAttemptMutation,
  useEvaluateFileAssessmentAttemptMutation,
} from "../app/assessmentApi";

const downloadSubmission = async (attemptId, fileName) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`http://localhost:5000/api/assessments/attempts/${attemptId}/file`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!response.ok) throw new Error("Could not download the submitted file.");
  const blob = await response.blob();
  const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = fileName; link.click(); URL.revokeObjectURL(link.href);
};

const AdminAssessmentEvaluation = ({ initialAttemptId = "" }) => {
  const [selectedAttemptId, setSelectedAttemptId] = useState(initialAttemptId);

   

  const [marks, setMarks] = useState({});
  const [success, setSuccess] = useState("");
  const [pageError, setPageError] = useState("");
  const [finalMarks, setFinalMarks] = useState("");
  const [feedback, setFeedback] = useState("");

  const {
    data: attemptsData,
    isLoading: attemptsLoading,
    error: attemptsError,
    refetch: refetchAttempts,
  } = useGetAttemptsForEvaluationQuery();

  const {
    data: reviewData,
    isLoading: reviewLoading,
    error: reviewError,
  } = useGetAttemptForEvaluationQuery(selectedAttemptId, {
    skip: !selectedAttemptId,
  });

  const [evaluateAttempt, { isLoading: saving }] =
    useEvaluateAssessmentAttemptMutation();
  const [evaluateFileAttempt, { isLoading: savingFile }] = useEvaluateFileAssessmentAttemptMutation();

  const attempts = attemptsData?.attempts || [];
  const questions = reviewData?.questions || [];

  const handleSelectAttempt = (attemptId) => {
    setSelectedAttemptId(attemptId);
    setMarks({});
    setSuccess("");
    setPageError("");
    setFinalMarks("");
    setFeedback("");
  };

  const handleMarkChange = (questionId, value) => {
    setMarks((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  const handleSaveEvaluation = async () => {
    try {
      setSuccess("");
      setPageError("");

      const evaluations = questions
        .filter((question) => question.questionType === "text")
        .filter(
          (question) =>
            question.evaluationStatus !== "evaluated" &&
            marks[question.questionId] !== undefined &&
            marks[question.questionId] !== ""
        )
        .map((question) => ({
          questionId: question.questionId,
          marksObtained: Number(marks[question.questionId]),
        }));

      if (evaluations.length === 0) {
        setPageError(
          "Please enter marks for at least one pending text answer."
        );
        return;
      }

      await evaluateAttempt({
        attemptId: selectedAttemptId,
        evaluations,
      }).unwrap();

      setSuccess("Evaluation marks saved successfully!");
      setMarks({});

      await refetchAttempts();
    } catch (error) {
      setPageError(
        error?.data?.message || "Could not save evaluation."
      );
    }
  };


  if (attemptsLoading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          mt: 5,
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (attemptsError) {
    return (
      <Alert severity="error">
        {attemptsError?.data?.message || "Could not load submissions."}
      </Alert>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight="bold" mb={3}>
        Assessment Evaluation
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            md: "350px 1fr",
          },
          gap: 3,
        }}
      >
        {/* Left side: Student submissions */}
        <Box>
          <Typography variant="h6" mb={2}>
            Pending Submissions ({attempts.length})
          </Typography>

          {attempts.length === 0 ? (
            <Alert severity="success">
              No pending evaluations.
            </Alert>
          ) : (
            <Stack spacing={2}>
              {attempts.map((attempt) => (
                <Card
                  key={attempt._id}
                  variant="outlined"
                  sx={{
                    border:
                      selectedAttemptId === attempt._id
                        ? "2px solid"
                        : "1px solid",
                    borderColor:
                      selectedAttemptId === attempt._id
                        ? "primary.main"
                        : "divider",
                  }}
                >
                  <CardContent>
                    <Typography fontWeight="bold">
                      {attempt.user?.name}
                    </Typography>

                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      {attempt.user?.email}
                    </Typography>

                    <Typography mt={1}>
                      {attempt.assessment?.title}
                    </Typography>

                    <Typography
                      variant="caption"
                      color="text.secondary"
                      display="block"
                    >
                      Submitted:{" "}
                      {attempt.submittedAt
                        ? new Date(
                            attempt.submittedAt
                          ).toLocaleString()
                        : "Not available"}
                    </Typography>

                    <Chip
                      size="small"
                      color="warning"
                      label={attempt.status}
                      sx={{ mt: 1 }}
                    />

                    <Button
                      fullWidth
                      variant="outlined"
                      sx={{ mt: 2 }}
                      onClick={() =>
                        handleSelectAttempt(attempt._id)
                      }
                    >
                      Evaluate
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          )}
        </Box>

        {/* Right side: Assessment evaluation */}
        <Box>
          {!selectedAttemptId ? (
            <Paper sx={{ p: 4, textAlign: "center" }}>
              <Typography color="text.secondary">
                Select a submission to review student answers.
              </Typography>
            </Paper>
          ) : reviewLoading ? (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                mt: 5,
              }}
            >
              <CircularProgress />
            </Box>
          ) : reviewError ? (
            <Alert severity="error">
              {reviewError?.data?.message ||
                "Could not load this submission."}
            </Alert>
          ) : (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight="bold">
                {reviewData?.attempt?.assessment?.title}
              </Typography>

              <Typography color="text.secondary" mb={2}>
                Student: {reviewData?.attempt?.user?.name}
              </Typography>
              {reviewData?.attempt?.submissionFile && <Button variant="outlined" sx={{ mb: 2 }} onClick={() => downloadSubmission(selectedAttemptId, reviewData.attempt.submissionFile.originalName).catch((error) => setPageError(error.message))}>Download {reviewData.attempt.submissionFile.originalName}</Button>}
              {reviewData?.attempt?.status === "evaluated" && <Alert severity="success" sx={{ mb: 2 }}>Evaluated: {reviewData.attempt.totalMarksObtained} / {reviewData.attempt.totalMarks}. {reviewData.attempt.feedback}</Alert>}

              <Divider sx={{ mb: 3 }} />

              {questions.map((question, index) => (
                <Card
                  key={question.questionId}
                  variant="outlined"
                  sx={{ mb: 2 }}
                >
                  <CardContent>
                    <Typography fontWeight="bold">
                      Q{index + 1}. {question.question}
                    </Typography>

                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Type: {question.questionType} | Maximum marks:{" "}
                      {question.weightage}
                    </Typography>

                    <Typography mt={2} fontWeight="medium">
                      Student's Answer:
                    </Typography>

                    <Typography
                      sx={{
                        whiteSpace: "pre-wrap",
                        bgcolor: "action.hover",
                        p: 2,
                        borderRadius: 1,
                        mt: 1,
                      }}
                    >
                      {question.studentAnswer ||
                        "No answer provided"}
                    </Typography>

                    {question.questionType === "mcq" ? (
                      <Box mt={2}>
                        <Chip
                          color={
                            question.evaluationStatus ===
                            "auto-graded"
                              ? "success"
                              : "default"
                          }
                          label="Automatically graded"
                        />

                        <Typography mt={1}>
                          Correct answer: {question.correctAnswer}
                        </Typography>

                        <Typography>
                          Marks awarded:{" "}
                          {question.marksObtained ?? 0} /{" "}
                          {question.weightage}
                        </Typography>
                      </Box>
                    ) : (
                      <Box mt={2}>
                        {question.evaluationStatus ===
                        "evaluated" ? (
                          <Alert severity="success">
                            Already evaluated:{" "}
                            {question.marksObtained} /{" "}
                            {question.weightage} marks
                          </Alert>
                        ) : (
                          <TextField
                            fullWidth
                            type="number"
                            label="Marks obtained"
                            value={
                              marks[question.questionId] ?? ""
                            }
                            onChange={(e) =>
                              handleMarkChange(
                                question.questionId,
                                e.target.value
                              )
                            }
                            inputProps={{
                              min: 0,
                              max: question.weightage,
                              step: 0.5,
                            }}
                            helperText={`Enter between 0 and ${question.weightage}`}
                          />
                        )}
                      </Box>
                    )}
                  </CardContent>
                </Card>
              ))}

              {reviewData?.attempt?.submissionFile && reviewData.attempt.status !== "evaluated" && <Stack spacing={2} sx={{ mb: 2 }}>
                <TextField type="number" label="Final marks" value={finalMarks} onChange={(e) => setFinalMarks(e.target.value)} inputProps={{ min: 0, max: reviewData.attempt.totalMarks, step: 0.5 }} helperText={`Out of ${reviewData.attempt.totalMarks}`} />
                <TextField label="Feedback" multiline minRows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
                <Button variant="contained" disabled={savingFile || finalMarks === ""} onClick={async () => { try { await evaluateFileAttempt({ attemptId: selectedAttemptId, marksObtained: Number(finalMarks), feedback }).unwrap(); setSuccess("Assessment evaluated successfully."); setPageError(""); await refetchAttempts(); } 
                catch (error) { setPageError(error?.data?.message || "Could not save evaluation."); } }}>{savingFile ? "Saving…" : "Mark evaluated"}</Button>
              </Stack>}

              {success && (
                <Alert severity="success" sx={{ mb: 2 }}>
                  {success}
                </Alert>
              )}

              {pageError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {pageError}
                </Alert>
              )}

              {!reviewData?.attempt?.submissionFile && <Button
                variant="contained"
                fullWidth
                onClick={handleSaveEvaluation}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Evaluation"}
              </Button>}
            </Paper>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default AdminAssessmentEvaluation;
