
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const assessmentApi = createApi({
  reducerPath: "assessmentApi",

  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5000/api",

    prepareHeaders: (headers) => {
      const token = localStorage.getItem("token");

      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      return headers;
    },
  }),

  tagTypes: ["Assessment", "Notification"],

  endpoints: (builder) => ({
    createAssessment: builder.mutation({
      query: (data) => ({
        url: "/assessments",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Assessment"],
    }),

    uploadAssessmentFile: builder.mutation({
      query: ({ assessmentId, file }) => {
        const body = new FormData();
        body.append("file", file);
        return {
          url: `/assessments/${assessmentId}/file`,
          method: "POST",
          body,
        };
      },
      invalidatesTags: ["Assessment"],
    }),

    uploadAttemptSubmission: builder.mutation({
      query: ({ attemptId, file }) => {
        const body = new FormData();
        body.append("file", file);
        return {
          url: `/assessments/attempts/${attemptId}/file`,
          method: "POST",
          body,
        };
      },
      invalidatesTags: ["Assessment"],
    }),

    addAssessmentQuestion: builder.mutation({
      query: ({ assessmentId, ...questionData }) => ({
        url: `/assessments/${assessmentId}/questions`,
        method: "POST",
        body: questionData,
      }),
      invalidatesTags: ["Assessment"],
    }),

    importMcqCsv: builder.mutation({
      query: ({ assessmentId, file }) => {
        const body = new FormData();
        body.append("file", file);
        return {
          url: `/assessments/${assessmentId}/questions/import-csv`,
          method: "POST",
          body,
        };
      },
      invalidatesTags: ["Assessment"],
    }),

    getAssessments: builder.query({
      query: () => "/assessments",
      providesTags: ["Assessment"],
    }),

    getAssessmentQuestions: builder.query({
      query: (assessmentId) => `/assessments/${assessmentId}/questions`,
      providesTags: ["Assessment"],
    }),

    updateAssessmentQuestion: builder.mutation({
      query: ({ assessmentId, questionId, ...body }) => ({
        url: `/assessments/${assessmentId}/questions/${questionId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Assessment"],
    }),

    deleteAssessmentQuestion: builder.mutation({
      query: ({ assessmentId, questionId }) => ({
        url: `/assessments/${assessmentId}/questions/${questionId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Assessment"],
    }),

    updateAssessmentStatus: builder.mutation({
      query: ({ assessmentId, status }) => ({
        url: `/assessments/${assessmentId}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Assessment"],
    }),

    deleteAssessment: builder.mutation({
      query: (assessmentId) => ({
        url: `/assessments/${assessmentId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Assessment"],
    }),

    getAvailableAssessments: builder.query({
      query: () => "/assessments/available",
      providesTags: ["Assessment"],
    }),

    getMyAssessmentAttempts: builder.query({
      query: () => "/assessments/my-attempts",
      providesTags: ["Assessment"],
    }),

    startAssessmentAttempt: builder.mutation({
      query: (assessmentId) => ({
        url: `/assessments/${assessmentId}/attempts`,
        method: "POST",
      }),
      invalidatesTags: ["Assessment"],
    }),

    getAttempt: builder.query({
      query: (attemptId) => `/assessments/attempts/${attemptId}`,
    }),

    saveAttemptAnswer: builder.mutation({
      query: ({ attemptId, questionId, answer }) => ({
        url: `/assessments/attempts/${attemptId}/answers`,
        method: "PUT",
        body: { questionId, answer },
      }),
    }),

    submitAssessmentAttempt: builder.mutation({
      query: (attemptId) => ({
        url: `/assessments/attempts/${attemptId}/submit`,
        method: "POST",
      }),
      invalidatesTags: ["Assessment"],
    }),

    getAdminUsers: builder.query({
      query: () => "/admin/users",
    }),

    getAttemptsForEvaluation: builder.query({
      query: () => "/assessments/admin/attempts",
      providesTags: ["Assessment"],
    }),

    getAttemptForEvaluation: builder.query({
      query: (attemptId) =>
        `/assessments/admin/attempts/${attemptId}`,
      providesTags: ["Assessment"],
    }),

    evaluateAssessmentAttempt: builder.mutation({
      query: ({ attemptId, evaluations }) => ({
        url: `/assessments/admin/attempts/${attemptId}/evaluate`,
        method: "PATCH",
        body: { evaluations },
      }),
      invalidatesTags: ["Assessment"],
    }),

    evaluateFileAssessmentAttempt: builder.mutation({
      query: ({ attemptId, marksObtained, feedback }) => ({
        url: `/assessments/admin/attempts/${attemptId}/evaluate`,
        method: "PATCH",
        body: { marksObtained, feedback },
      }),
      invalidatesTags: ["Assessment"],
    }),

  

    getNotifications: builder.query({
    query: ({ page = 1, limit = 10, filter = "all" } = {}) =>
        `/notifications?page=${page}&limit=${limit}&filter=${filter}`,
    providesTags: ["Notification"],
    }),


    markNotificationAsRead: builder.mutation({
      query: (notificationId) => ({
        url: `/notifications/${notificationId}/read`,
        method: "PATCH",
      }),
      invalidatesTags: ["Notification"],
    }),

    markAllNotificationsAsRead: builder.mutation({
      query: () => ({
        url: "/notifications/read-all",
        method: "PATCH",
      }),
      invalidatesTags: ["Notification"],
    }),
  }),
});

export const {
  useCreateAssessmentMutation,
  useUploadAssessmentFileMutation,
  useUploadAttemptSubmissionMutation,
  useAddAssessmentQuestionMutation,
  useImportMcqCsvMutation,
  useGetAdminUsersQuery,
  useGetAssessmentsQuery,
  useGetAssessmentQuestionsQuery,
  useUpdateAssessmentQuestionMutation,
  useDeleteAssessmentQuestionMutation,
  useUpdateAssessmentStatusMutation,
  useDeleteAssessmentMutation,
  useGetAvailableAssessmentsQuery,
  useGetMyAssessmentAttemptsQuery,
  useStartAssessmentAttemptMutation,
  useGetAttemptQuery,
  useSaveAttemptAnswerMutation,
  useSubmitAssessmentAttemptMutation,
  useGetAttemptsForEvaluationQuery,
  useGetAttemptForEvaluationQuery,
  useEvaluateAssessmentAttemptMutation,
  useEvaluateFileAssessmentAttemptMutation,

  useGetNotificationsQuery,
  useMarkNotificationAsReadMutation,
  useMarkAllNotificationsAsReadMutation,
} = assessmentApi;
