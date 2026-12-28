
import Assessment from "../models/Assessment.js";
import AssessmentQuestion from "../models/AssessmentQuestion.js";

const parseCsv = (source) => {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const input = source.replace(/^\uFEFF/, "");

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];

    if (quoted) {
      if (character === '"' && input[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        cell += character;
      }
    } else if (character === '"' && cell.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(cell);
      cell = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && input[index + 1] === "\n") index += 1;
      row.push(cell);

      if (row.some((value) => value.trim() !== "")) {
        rows.push(row);
      }

      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  if (quoted) throw new Error("CSV contains an unclosed quoted value.");

  row.push(cell);

  if (row.some((value) => value.trim() !== "")) {
    rows.push(row);
  }

  return rows;
};



export const importMcqCsv = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.assessmentId);

    if (!assessment) {
      return res.status(404).json({
        message: "Assessment not found.",
      });
    }

    if (assessment.status !== "draft") {
      return res.status(400).json({
        message: "Questions can only be imported while the assessment is a draft.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Choose a CSV file.",
      });
    }

    const rows = parseCsv(req.file.buffer.toString("utf8"));

    if (rows.length < 2) {
      return res.status(400).json({
        message: "The CSV must contain a header and at least one question.",
      });
    }

    const headers = rows[0].map((value) =>
      value.trim().toLowerCase()
    );

    const optionHeaders = headers
      .filter((header) => /^option\d+$/.test(header))
      .sort(
        (first, second) =>
          Number(first.slice(6)) - Number(second.slice(6))
      );

    const required = ["question", "weightage", "option1", "option2"];

    if (
      required.some((header) => !headers.includes(header)) ||
      new Set(headers).size !== headers.length
    ) {
      return res.status(400).json({
        message:
          "CSV headers must include question, option1, option2, and weightage.",
      });
    }

    if (
      headers.some(
        (header) =>
          !["question", "weightage", "correctanswer"].includes(header) &&
          !optionHeaders.includes(header)
      )
    ) {
      return res.status(400).json({
        message:
          "Unsupported CSV column. Use question, option1..optionN, correctAnswer, and weightage.",
      });
    }

    if (rows.length - 1 > 500) {
      return res.status(400).json({
        message: "A CSV can contain at most 500 questions.",
      });
    }

    const column = Object.fromEntries(
      headers.map((header, index) => [header, index])
    );

    const questions = [];

   
    for (const [rowIndex, values] of rows.slice(1).entries()) {
      const line = rowIndex + 2;

      if (values.length !== headers.length) {
        return res.status(400).json({
          message: `Invalid CSV structure on row ${line}. Check the number of columns.`,
        });
      }

      const question = (values[column.question] || "").trim();

      const options = optionHeaders
        .map((header) => (values[column[header]] || "").trim())
        .filter(Boolean);

      const correctAnswer = column.correctanswer !== undefined
        ? (values[column.correctanswer] || "").trim()
        : "";

      const weightage = Number(
        (values[column.weightage] || "").trim()
      );

      if (!question ||!Number.isFinite(weightage) ||weightage <= 0 ) {
        return res.status(400).json({
          message: `Invalid question or weightage on CSV row ${line}.`,
        });
      }
      let questionType;

      if (options.length > 0) {questionType = "mcq";

        if (options.length < 2 ||new Set(options).size !== options.length ||!correctAnswer ||
        !options.includes(correctAnswer)
        ) {
          return res.status(400).json({
            message: `Invalid MCQ on CSV row ${line}. Provide at least two unique options and a correctAnswer matching one of them.`,
          });
        }
      } else {
        questionType = "text";

        if (correctAnswer) {
          return res.status(400).json({
            message: `Text question on CSV row ${line} must not have a correctAnswer.`,
          });
        }
      }

      questions.push({
        assessment: assessment._id,
        question,
        questionType,
        options: questionType === "mcq" ? options : [],
        correctAnswer: questionType === "mcq" ? correctAnswer : undefined,
        weightage,
      });
    }

    const nextOrder = await AssessmentQuestion.countDocuments({
      assessment: assessment._id,
    });

    await AssessmentQuestion.insertMany(
      questions.map((item, index) => ({
        ...item,
        order: nextOrder + index + 1,
      }))
    );

    assessment.totalMarks = await AssessmentQuestion.aggregate([
      {
        $match: {
          assessment: assessment._id,
        },
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: "$weightage",
          },
        },
      },
    ]).then((result) => result[0]?.total || 0);

    await assessment.save();

    const mcqCount = questions.filter(
      (item) => item.questionType === "mcq"
    ).length;

    const textCount = questions.filter(
      (item) => item.questionType === "text"
    ).length;

    return res.status(201).json({
      message: "Questions imported successfully.",
      importedCount: questions.length,
      mcqCount,
      textCount,
      totalMarks: assessment.totalMarks,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message || "Could not import the CSV file.",
    });
  }
};

export const addAssessmentQuestion = async (req, res) => {
  try {
    const { assessmentId } = req.params;

    const {
      question,
      questionType,
      options,
      correctAnswer,
      weightage,
    } = req.body;

    const assessment = await Assessment.findById(assessmentId);

    if (!assessment) {
      return res.status(404).json({
        message: "Assessment not found",
      });
    }

    if (assessment.status !== "draft") {
      return res.status(400).json({
        message: "Questions can only be changed while the assessment is a draft.",
      });
    }

    const questionCount = await AssessmentQuestion.countDocuments({
      assessment: assessmentId,
    });

    const order = questionCount + 1;

    const newQuestion = await AssessmentQuestion.create({
      assessment: assessmentId,
      question,
      questionType,
      options: questionType === "mcq" ? options : [],
      correctAnswer: questionType === "mcq" ? correctAnswer : undefined,
      weightage,
      order,
    });

    assessment.totalMarks += Number(weightage);
    await assessment.save();

    return res.status(201).json({
      message: "Question added successfully",
      question: newQuestion,
      totalMarks: assessment.totalMarks,
    });
  } catch (error) {
    return res.status(400).json({message: error.message,});
  }
};

export const getAssessmentQuestions = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.assessmentId);

    if (!assessment) {return res.status(404).json({message: "Assessment not found", });
    }

    const questions = await AssessmentQuestion.find({assessment: assessment._id,
    }).sort({ order: 1 });

    res.json({ questions });
  } catch (error) {es.status(400).json({message: error.message,});}
};

export const updateAssessmentQuestion = async (req, res) => {
  try {
    const question = await AssessmentQuestion.findOne({
      _id: req.params.questionId,
      assessment: req.params.assessmentId,
    });

    if (!question) {
      return res.status(404).json({
        message: "Question not found",
      });
    }

    const assessment = await Assessment.findById(req.params.assessmentId);

    if (assessment.status !== "draft") {
      return res.status(400).json({
        message: "Questions can only be changed while the assessment is a draft.",
      });
    }

    const {
      question: text,
      questionType,
      options,
      correctAnswer,
      weightage,
    } = req.body;

    question.question = text;
    question.questionType = questionType;
    question.options = questionType === "mcq" ? options : [];
    question.correctAnswer =
      questionType === "mcq" ? correctAnswer : undefined;
    question.weightage = weightage;

    await question.save();

    assessment.totalMarks = await AssessmentQuestion.aggregate([
      {
        $match: {assessment: assessment._id,},
      },
      {
        $group: {_id: null,total: {$sum: "$weightage", },},
      },
    ]).then((rows) => rows[0]?.total || 0);

    await assessment.save();

    res.json({
      question,
      totalMarks: assessment.totalMarks,
    });
  } catch (error) {res.status(400).json({message: error.message,});}
};

export const deleteAssessmentQuestion = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.assessmentId);

    if (!assessment) {
      return res.status(404).json({
        message: "Assessment not found",
      });
    }

    if (assessment.status !== "draft") {
      return res.status(400).json({
        message: "Questions can only be changed while the assessment is a draft.",
      });
    }
    const question = await AssessmentQuestion.findOneAndDelete({
      _id: req.params.questionId,
      assessment: assessment._id,
    });

    if (!question) {
      return res.status(404).json({
        message: "Question not found",
      });
    }

    const remaining = await AssessmentQuestion.find({
      assessment: assessment._id,
    }).sort({ order: 1 });

    await Promise.all(
      remaining.map((item, index) =>
        AssessmentQuestion.updateOne(
          { _id: item._id },
          { order: index + 1 }
        )
      )
    );

    assessment.totalMarks = remaining.reduce(
      (sum, item) => sum + item.weightage,
      0
    );

    await assessment.save();

    res.json({
      message: "Question deleted",
      totalMarks: assessment.totalMarks,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};
