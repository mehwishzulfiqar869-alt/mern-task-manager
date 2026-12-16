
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

import DeleteTwoToneIcon  from "@mui/icons-material/DeleteTwoTone";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useState as useLocalState } from "react";
import { useGetAssessmentsQuery, useGetAssessmentQuestionsQuery, useUpdateAssessmentQuestionMutation, useDeleteAssessmentQuestionMutation, useUpdateAssessmentStatusMutation, useDeleteAssessmentMutation, useUploadAssessmentFileMutation, useImportMcqCsvMutation } from "../app/assessmentApi";
import AddAssessmentQuestion from "./AddAssessmentQuestion";

const AssessmentQuestionManager = () => {
  const [selectedAssessmentId, setSelectedAssessmentId] = useState("");
  const [editing, setEditing] = useLocalState(null);
  const [actionError, setActionError] = useLocalState("");
  const downloadAssessmentFile = async (assessment) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`http://localhost:5000/api/assessments/${assessment._id}/file`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!response.ok) throw new Error("Could not download the assessment file.");
      const blob = await response.blob(); const link = document.createElement("a");
      link.href = URL.createObjectURL(blob); link.download = assessment.assessmentFile?.originalName || "assessment"; link.click(); URL.revokeObjectURL(link.href);
    } catch (error) { setActionError(error.message); }
  };

  const {
    data,
    isLoading,
    isError,
  } = useGetAssessmentsQuery();

  const assessments = data?.assessments || [];

  const selectedAssessment = assessments.find(
    (assessment) => assessment._id === selectedAssessmentId
  );
  const { data: questionData } = useGetAssessmentQuestionsQuery(selectedAssessmentId, { skip: !selectedAssessmentId });
  const [updateQuestion, updateState] = useUpdateAssessmentQuestionMutation();
  const [deleteQuestion] = useDeleteAssessmentQuestionMutation();
  const [updateStatus, statusState] = useUpdateAssessmentStatusMutation();
  const [deleteAssessment] = useDeleteAssessmentMutation();
  const [uploadFile, uploadFileState] = useUploadAssessmentFileMutation();
  const [importCsv, importCsvState] = useImportMcqCsvMutation();
  const [csvSuccess, setCsvSuccess] = useState("");
  const questions = questionData?.questions || [];

  const saveQuestion = async (event) => {
    event.preventDefault();
    try {
      await updateQuestion({ assessmentId: selectedAssessmentId, questionId: editing._id, ...editing, weightage: Number(editing.weightage) }).unwrap();
      setEditing(null);
      setActionError("");
    } catch (err) { setActionError(err.data?.message || "Could not update question."); }
  };

  const downloadCsvTemplate = () => {
    const content = "question,option1,option2,option3,option4,correctAnswer,weightage\n\"What is 2 + 2?\",3,4,5,6,4,2\n";
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "mcq-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !selectedAssessmentId) return;
    setCsvSuccess("");
    try {
      const result = await importCsv({ assessmentId: selectedAssessmentId, file }).unwrap();
      setCsvSuccess(`${result.importedCount} MCQ(s) imported. Total marks: ${result.totalMarks}.`);
      setActionError("");
    } catch (error) {
      setActionError(error.data?.message || "Could not import the CSV file.");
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
              onChange={(e) =>
                setSelectedAssessmentId(e.target.value)
              }
            >
              {assessments.map((assessment) => (
                <MenuItem
                  key={assessment._id}
                  value={assessment._id}
                >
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

              <Stack direction="row" spacing={1} alignItems="center" mb={2}>
                <Chip label={selectedAssessment.status} color=
                {selectedAssessment.status === "published" ? "success" : selectedAssessment.status === "closed" ? "default" : "warning"} />
                {selectedAssessment.status !== "published" && <Button disabled={statusState.isLoading || (questions.length === 0 && !selectedAssessment.assessmentFile?.filename)} onClick={async () => { try { await updateStatus({ assessmentId: selectedAssessment._id, status: "published" }).unwrap(); setActionError(""); } catch (err) { setActionError(err.data?.message || "Could not publish assessment."); } }}>Publish</Button>}
                {selectedAssessment.status === "published" && <Button color="warning" disabled={statusState.isLoading} onClick={() => updateStatus({ assessmentId: selectedAssessment._id, status: "closed" })}>Close assessment</Button>}
                {selectedAssessment.status === "closed" && <Button disabled={statusState.isLoading} onClick={() => updateStatus({ assessmentId: selectedAssessment._id, status: "published" })}>Reopen</Button>}
                {selectedAssessment.status === "draft" && <Button color="error" onClick={async () => { if (window.confirm("Delete this draft assessment and its questions?")) await deleteAssessment(selectedAssessment._id); }}>Delete assessment</Button>}
              </Stack>
              {actionError && <Alert severity="error" sx={{ mb: 2 }}>{actionError}</Alert>}
              {csvSuccess && <Alert severity="success" sx={{ mb: 2 }}>{csvSuccess}</Alert>}

              <Box sx={{ mb: 3, p: 2, border: "1px solid", borderColor: "divider", borderRadius: 1 }}>
                <Typography variant="h6" mb={2}>Assessment content</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 0 }}>
                  <Box sx={{ display: "flex", flexDirection: "column", minHeight: 140, pr: { md: 2 } }}>
        
                    {selectedAssessment.assessmentFile?.originalName
                      ? <Typography variant="body2" color="text.secondary" noWrap title={selectedAssessment.assessmentFile.originalName}>{selectedAssessment.assessmentFile.originalName}</Typography>
                      : <Typography variant="body2" color="text.secondary">No document uploaded</Typography>}
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: "auto", pt: 2 }}>
                      {["draft", "closed"].includes(selectedAssessment.status) && <Button component="label" variant="outlined" disabled={uploadFileState.isLoading}>
                        {uploadFileState.isLoading ? "Uploading…" : selectedAssessment.assessmentFile?.originalName ? "Replace document" : "Choose PDF/DOCX"}
                        <input hidden type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; try { await uploadFile({ assessmentId: selectedAssessment._id, file }).unwrap(); setActionError(""); } catch (err) { setActionError(err.data?.message || "Could not upload file."); } e.target.value = ""; }} />
                      </Button>}
                      {selectedAssessment.assessmentFile?.filename && <Button variant="text" onClick={() => downloadAssessmentFile(selectedAssessment)}>Download</Button>}
                    </Stack>
                  </Box>

                  <Box sx={{ display: "flex", flexDirection: "column", minHeight: 140, borderLeft: { md: "1px solid" }, borderColor: "divider", pl: { md: 2 }, pt: { xs: 2, md: 0 }, borderTop: { xs: "1px solid", md: "none" } }}>
                    <Typography variant="subtitle1" fontWeight="bold" mb={1}>MCQ questions (CSV)</Typography>
                    <Typography variant="body2" color="text.secondary">Use the CSV template.</Typography>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: "auto", pt: 2 }}>
                      {selectedAssessment.status === "draft" && <Button component="label" variant="contained" disabled={importCsvState.isLoading}>
                        {importCsvState.isLoading ? "Importing…" : "Choose CSV"}
                        <input hidden type="file" accept=".csv,text/csv" onChange={handleCsvImport} />
                      </Button>}
                      <Button variant="text" onClick={downloadCsvTemplate}>Download</Button>
                    </Stack>
                  </Box>
                </Box>
              </Box>

              <Accordion disableGutters elevation={0} sx={{ mb: 3, border: "1px solid", borderColor: "divider", "&:before": { display: "none" } }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="h6">Manage questions ({questions.length})</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  {questions.length > 0 ? <Stack spacing={1} mb={selectedAssessment.status === "draft" ? 3 : 0}>
                    {questions.map((item, index) => <Box key={item._id} sx={{ p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: 1 }}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography sx={{ flex: 1 }}>{index + 1}. {item.question} ({item.weightage} marks)</Typography>
                        {selectedAssessment.status === "draft" && <><IconButton aria-label="Edit question" onClick={() => setEditing({ ...item, options: [...(item.options || []), "", "", "", ""].slice(0, 4) })}><EditOutlinedIcon /></IconButton><IconButton aria-label="Delete question" color="error" onClick={() => { if (window.confirm("Delete this question?")) deleteQuestion({ assessmentId: selectedAssessment._id, questionId: item._id }); }}><DeleteTwoToneIcon /></IconButton></>}
                      </Stack>
                      <Typography variant="body2" color="text.secondary">{item.questionType === "mcq" ? "Multiple choice" : "Text answer"}</Typography>
                    </Box>)}
                  </Stack> : <Typography color="text.secondary" sx={{ mb: selectedAssessment.status === "draft" ? 3 : 0 }}>No questions added.</Typography>}
                  {selectedAssessment.status === "draft" && <AddAssessmentQuestion assessmentId={selectedAssessment._id} />}
                </AccordionDetails>
              </Accordion>
            </Box>
          )}
        </>
      )}
      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={saveQuestion}>
          <DialogTitle>Edit question</DialogTitle>
          <DialogContent><Stack spacing={2} sx={{ pt: 1}}>
            <TextField label="Question" multiline value={editing?.question || ""} onChange={(e) => setEditing({ ...editing, question: e.target.value })} required />
            <TextField select label="Question type" value={editing?.questionType || "mcq"} onChange={(e) => setEditing({ ...editing, questionType: e.target.value, options: e.target.value === "mcq" ? editing.options : [], correctAnswer: "" })}><MenuItem value="mcq">Multiple choice</MenuItem><MenuItem value="text">Text answer</MenuItem></TextField>
            {editing?.questionType === "mcq" && <>{editing.options.map((option, i) => <TextField key={i} label={`Option ${i + 1}`} value={option} onChange={(e) => { const options = [...editing.options]; options[i] = e.target.value; setEditing({ ...editing, options }); }} required />)}
                <TextField select label="Correct answer" value={editing.correctAnswer || ""} onChange={(e) => setEditing({ ...editing, correctAnswer: e.target.value })} required>{editing.options.filter(Boolean).map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}</TextField></>}
            <TextField type="number" label="Marks" value={editing?.weightage || ""} inputProps={{ min: 0.01, step: 0.01 }} onChange={(e) => setEditing({ ...editing, weightage: e.target.value })} required />
          </Stack></DialogContent>
          <DialogActions><Button onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" disabled={updateState.isLoading}>Save changes</Button></DialogActions>
        </Box>
      </Dialog>
    </Paper>
  );
};

export default AssessmentQuestionManager;
