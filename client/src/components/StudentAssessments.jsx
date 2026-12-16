import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress,
  FormControlLabel, LinearProgress, Paper, Radio, RadioGroup, Stack,
  TextField, Typography,
} from "@mui/material";

import {
  useGetAvailableAssessmentsQuery,
  useGetMyAssessmentAttemptsQuery,
  useStartAssessmentAttemptMutation,
  useGetAttemptQuery,
  useSaveAttemptAnswerMutation,
  useSubmitAssessmentAttemptMutation,
  useUploadAttemptSubmissionMutation,
} from "../app/assessmentApi";

const downloadFile = async (url, fallbackName) => {
  const headers = {};
  const token = localStorage.getItem("token");
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`http://localhost:5000/api${url}`, { headers });
  if (!response.ok) throw new Error("Could not download the file.");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fallbackName;
  link.click();
  URL.revokeObjectURL(link.href);
};

const errorText = (error, fallback) =>
  error?.data?.message || fallback;

function StudentAssessments() {
  
  const { data, isLoading, isError } =
    useGetAvailableAssessmentsQuery();

  const { data: attemptsData } =
    useGetMyAssessmentAttemptsQuery();

 
  const [startAttempt, startState] =
    useStartAssessmentAttemptMutation();

  const [saveAnswer] =
    useSaveAttemptAnswerMutation();

  const [submitAttempt, submitState] =
    useSubmitAssessmentAttemptMutation();
  const [uploadSubmission, uploadSubmissionState] = useUploadAttemptSubmissionMutation();
  const [selectedSubmission, setSelectedSubmission] = useState(null);


  const [attemptId, setAttemptId] = useState("");

  const {
    data: attemptData,
    isLoading: attemptLoading,
    refetch,
  } = useGetAttemptQuery(attemptId, {
    skip: !attemptId,
  });


  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [saveState, setSaveState] = useState("Saved");
  const [pageError, setPageError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);


  const saveTimers = useRef({});
  const saving = useRef(Promise.resolve());
  const submitRef = useRef(null);


  const syncedAttemptKey = useRef(null);


  const assessments = data?.assessments || [];
  const questions = attemptData?.questions || [];
  const currentQuestion = questions[currentIndex];

  const completedAttempts = attemptsData?.attempts || [];

  const completedFor = (assessmentId) =>
    completedAttempts.filter(
      (item) => item.assessment?._id === assessmentId
    );

  const attempt = attemptData?.attempt;

  const isActive = attempt?.status === "in-progress";

  const result =
    attempt && !isActive ? attempt : null;

  const currentSyncKey = attempt?._id
    ? `${attempt._id}-${attemptData?.assessment?.duration ?? ""}`
    : null;

 
  useEffect(() => {
    if (!currentSyncKey || !attemptData?.attempt) return;

    if (syncedAttemptKey.current === currentSyncKey) return;

    syncedAttemptKey.current = currentSyncKey;

    const currentAttempt = attemptData.attempt;

  
    setAnswers(
      Object.fromEntries(
        (currentAttempt.answers || []).map((item) => [
          item.question,
          item.answer || "",
        ])
      )
    );

   
    const deadline = new Date(currentAttempt.deadlineAt).getTime();

    const currentTime = Date.now();

    setSecondsLeft(
      Math.max(
        0,
        Math.ceil((deadline - currentTime) / 1000)
      )
    );

    setCurrentIndex(0);
    setPageError("");
    setSaveState("Saved");
  }, [currentSyncKey, attemptData]);

  useEffect(() => {
    if (!isActive) return undefined;

    const timer = window.setInterval(() => {
      const deadline = new Date(attempt.deadlineAt).getTime();

      const remaining = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000)
      );

      setSecondsLeft(remaining);

      if (remaining === 0) {
        window.clearInterval(timer);
        submitRef.current?.();
      }
    }, 1000);

    return () => window.clearInterval(timer);

  }, [
    isActive,
    attempt?.startedAt,
     attempt?.deadlineAt,
    attemptData?.assessment?.duration,
  ]);

  useEffect(() => {
      const timers = saveTimers.current;
    return () => {
      Object.values(timers).forEach(
        (timer) => window.clearTimeout(timer)
      );
    };
  }, []);

  const formattedTime = useMemo(
    () =>
      `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`,
    [secondsLeft]
  );
  const begin = async (assessment) => {
    setPageError("");

    try {
      const response = await startAttempt(
        assessment._id
      ).unwrap();

      setAttemptId(response.attempt._id);

    } catch (error) {
      setPageError(
        errorText(error, "Could not start this assessment.")
      );
    }
  };

  const persistAnswer = useCallback((questionId, answer) => {
    if (!attempt) return Promise.resolve();

    setSaveState("Saving…");

    saving.current = saving.current
      .catch(() => {})
      .then(() =>
        saveAnswer({
          attemptId: attempt._id,
          questionId,
          answer,
        }).unwrap()
      );

    return saving.current
      .then(() => setSaveState("Saved"))
      .catch((error) => {
        setSaveState("Not saved");

        setPageError(
          errorText(
            error,
            "Answer was not saved. Please try again."
          )
        );

        throw error;
      });
  } ,   [attempt, saveAnswer]);

 
  const changeAnswer = (questionId, answer) => {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: answer,
    }));

    setSaveState("Saving…");

    window.clearTimeout(
      saveTimers.current[questionId]
    );

    saveTimers.current[questionId] =
      window.setTimeout(() => {
        persistAnswer(questionId, answer).catch(() => {});
        delete saveTimers.current[questionId];
      }, 400);
  };

  const goTo = async (nextIndex) => {
    if (
      currentQuestion &&
      saveTimers.current[currentQuestion._id]
    ) {
      window.clearTimeout(
        saveTimers.current[currentQuestion._id]
      );

      delete saveTimers.current[currentQuestion._id];

      try {
        await persistAnswer(
          currentQuestion._id,
          answers[currentQuestion._id] || ""
        );
      } catch {
        return;
      }
    }

    setCurrentIndex(nextIndex);
  };

  

const submit = useCallback(async () => {
  if (!attempt || submitState.isLoading) return;

  try {
    if (currentQuestion) {
      window.clearTimeout(
        saveTimers.current[currentQuestion._id]
      );

      delete saveTimers.current[currentQuestion._id];

      await persistAnswer(
        currentQuestion._id,
        answers[currentQuestion._id] || ""
      );
    }

    await saving.current;

    await submitAttempt(attempt._id).unwrap();

    setPageError("");

    await refetch();

  } catch (error) {
    setPageError(
      errorText(
        error,
        "Could not submit. Check your connection and try again."
      )
    );
  }
}, [
  attempt,
  submitState.isLoading,
  currentQuestion,
  persistAnswer,
  answers,
  submitAttempt,
  refetch,
]);

  const uploadCompletedFile = async () => {
    if (!selectedSubmission || !attempt) return;
    try {
      await uploadSubmission({ attemptId: attempt._id, file: selectedSubmission }).unwrap();
      setSelectedSubmission(null);
      setPageError("");
      await refetch();
    } catch (error) { setPageError(errorText(error, "Could not upload the completed file.")); }
  };



  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);


  if (attemptId && attemptLoading) {
    return (
      <Paper sx={{ p: 3, mb: 3, textAlign: "center" }}>
        <CircularProgress />
      </Paper>
    );
  }


  if (attemptId && attemptData) {


    if (result) {
      return (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h5" fontWeight="bold">
            {attemptData.assessment.title}: result
          </Typography>

          <Alert
            severity={
              result.status === "pending"
                ? "info"
                : result.status === "expired"
                ? "warning"
                : "success"
            }
            sx={{ my: 2 }}
          >
            {result.status === "pending"
              ? "Submitted. Text answers are waiting for admin review."
              : result.status === "expired"
              ? "Time ended. Your saved answers were submitted."
              : "Assessment submitted."}
          </Alert>

          <Typography variant="h4">
            {result.totalMarksObtained} / {result.totalMarks} marks
          </Typography>
          {result.feedback && <Alert severity="info" sx={{ mt: 2 }}>Admin feedback: {result.feedback}</Alert>}

          <Button
            sx={{ mt: 2 }}
            onClick={() => setAttemptId("")}
          >
            Back to assessments
          </Button>
        </Paper>
      );
    }

    return (
      <Paper sx={{ p: { xs: 2, sm: 4 }, mb: 3 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          gap={1}
        >
          <Box>
            <Typography variant="h5" fontWeight="bold">
              {attemptData.assessment.title}
            </Typography>

            <Typography color="text.secondary">
              {attemptData.assessment.instructions}
            </Typography>
          {attemptData.assessment.fileName && <Button size="small" sx={{ mt: 1 }} onClick={() => downloadFile(`/assessments/${attemptData.assessment._id}/file`, attemptData.assessment.fileName).catch((error) => setPageError(error.message))}>Download assessment file</Button>}
          </Box>

          <Chip
            color={secondsLeft < 60 ? "error" : "primary"}
            label={`Time left: ${formattedTime}`}
          />
        </Stack>

        {pageError && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {pageError}
          </Alert>
        )}

        <Alert severity="info" sx={{ mt: 2 }}>
          Download the assessment document, then upload your completed PDF or DOCX before submitting. The timer ends at the server deadline shown above.
        </Alert>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }} sx={{ mt: 2 }}>
          <Button component="label" variant="outlined" disabled={secondsLeft === 0 || uploadSubmissionState.isLoading}>
            {selectedSubmission?.name || "Choose completed PDF or DOCX"}
            <input hidden type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => setSelectedSubmission(e.target.files?.[0] || null)} />
          </Button>
          <Button variant="contained" disabled={!selectedSubmission || secondsLeft === 0 || uploadSubmissionState.isLoading} onClick={uploadCompletedFile}>
            {uploadSubmissionState.isLoading ? "Uploading…" : "Upload / replace submission"}
          </Button>
          {attempt.submissionFile?.originalName && <Typography variant="body2">Uploaded: {attempt.submissionFile.originalName}</Typography>}
        </Stack>

        <Box sx={{ mt: 3, mb: 2 }}>
          <LinearProgress
            variant="determinate"
            value={
              questions.length
                ? ((currentIndex + 1) / questions.length) * 100
                : 0
            }
          />

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 1 }}
          >
            {questions.length ? `Question ${currentIndex + 1} of ${questions.length}` : "Complete the downloaded assessment document"}
            {questions.length > 0 && ` · ${saveState}`}
          </Typography>
        </Box>

        {currentQuestion && (
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                {currentIndex + 1}. {currentQuestion.question}
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mb: 2 }}
              >
                {currentQuestion.weightage} marks
              </Typography>

              {currentQuestion.questionType === "mcq" ? (
                <RadioGroup
                  value={answers[currentQuestion._id] || ""}
                  onChange={(event) =>
                    changeAnswer(
                      currentQuestion._id,
                      event.target.value
                    )
                  }
                >
                  {currentQuestion.options.map((option) => (
                    <FormControlLabel
                      key={option}
                      value={option}
                      control={<Radio />}
                      label={option}
                    />
                  ))}
                </RadioGroup>
              ) : (
                <TextField
                  fullWidth
                  multiline
                  minRows={4}
                  label="Your answer"
                  value={answers[currentQuestion._id] || ""}
                  onChange={(event) =>
                    changeAnswer(
                      currentQuestion._id,
                      event.target.value
                    )
                  }
                />
              )}
            </CardContent>
          </Card>
        )}

        <Stack
          direction="row"
          justifyContent="space-between"
          sx={{ mt: 2 }}
        >
          <Button
            disabled={currentIndex === 0}
            onClick={() => goTo(currentIndex - 1)}
          >
            Back
          </Button>

          {currentIndex < questions.length - 1 ? (
            <Button
              variant="contained"
              onClick={() => goTo(currentIndex + 1)}
            >
              Save and next
            </Button>
          ) : (
            <Button
              variant="contained"
              color="success"
              disabled={submitState.isLoading}
              onClick={submit}
            >
              {submitState.isLoading
                ? "Submitting…"
                : "Submit assessment"}
            </Button>
          )}
        </Stack>
      </Paper>
    );
  }

  // Student assessment dashboard
  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Typography
        variant="h5"
        fontWeight="bold"
        gutterBottom
      >
        Assessments
      </Typography>

      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Published assessments are available here.
        Your answers save automatically as you go.
      </Typography>

      {pageError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {pageError}
        </Alert>
      )}

      {isLoading ? (
        <CircularProgress />
      ) : isError ? (
        <Alert severity="error">
          Could not load assessments.
        </Alert>
      ) : assessments.length === 0 ? (
        <Alert severity="info">
          There are no published assessments right now.
        </Alert>
      ) : (
        <Stack spacing={2}>
          {assessments.map((assessment) => {
            const previous = completedFor(assessment._id);

            const remaining = Math.max(
              0,
              assessment.maxAttempts - previous.length
            );

            return (
              <Card
                key={assessment._id}
                variant="outlined"
              >
                <CardContent>
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    justifyContent="space-between"
                    alignItems={{ sm: "center" }}
                    gap={2}
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h6">
                        {assessment.title}
                      </Typography>

                      <Typography color="text.secondary">
                        {assessment.duration} minutes
                        {" · "}
                        {assessment.totalMarks} marks
                        {" · "}
                        {remaining} attempt
                        {remaining === 1 ? "" : "s"} left
                      </Typography>

                      {assessment.instructions && (
                        <Typography sx={{ mt: 1 }}>
                          {assessment.instructions}
                        </Typography>
                      )}
                      {assessment.assessmentFile?.originalName && <Button size="small" sx={{ mt: 1 }} 
                      onClick={() => downloadFile(`/assessments/${assessment._id}/file`,
                       assessment.assessmentFile.originalName || `${assessment.title}.pdf`).catch((error) => setPageError(error.message))}>Download assessment file</Button>}

                      {previous.filter((item) =>item.status !== "in-progress").map((item) => (
                          <Button
                            key={item._id}
                            size="small"
                            sx={{ mt: 1, mr: 1 }}
                            onClick={() => setAttemptId(item._id)}
                          >
                            View result:{" "}
                            {item.totalMarksObtained}
                            {" / "}
                            {item.totalMarks}
                          </Button>
                        ))}
                    </Box>

                    <Stack direction="row" spacing={1}  sx={{ ml: "auto", flexShrink: 0 }}>
                      {previous.some(
                        (item) =>
                          item.status === "in-progress"
                      ) && (
                        <Button
                          variant="outlined"
                          disabled={startState.isLoading}
                          onClick={() => begin(assessment)}
                        >
                          Resume
                        </Button>
                      )}

                      {remaining > 0 && (
                        <Button
                          variant="contained"
                          disabled={startState.isLoading}
                          onClick={() => begin(assessment)}
                        >
                          {previous.length
                            ? "Try again"
                            : "Start assessment"}
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}
    </Paper>
  );
}

export default StudentAssessments;
