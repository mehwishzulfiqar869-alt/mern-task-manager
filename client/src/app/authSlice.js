
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import API from "../api/axios";

const storedToken = localStorage.getItem("token");

const validToken =
  storedToken && storedToken !== "undefined"
    ? storedToken
    : null;

const storedUserData = localStorage.getItem("user");

let storedUser;

try {
  storedUser =
    storedUserData && storedUserData !== "undefined"
      ? JSON.parse(storedUserData)
      : null;
} catch {
  storedUser = null;
  localStorage.removeItem("user");
}

if (!validToken) {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (formData, { rejectWithValue }) => {
    try {
      const response = await API.post("/auth/login", formData);

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Login failed"
      );
    }
  }
);

export const signupUser = createAsyncThunk(
  "auth/signupUser",
  async (formData, { rejectWithValue }) => {
    try {
      const response = await API.post("/auth/signup", formData);

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Signup failed"
      );
    }
  }
);

export const forgotPassword = createAsyncThunk(
  "auth/forgotPassword",
  async (email, { rejectWithValue }) => {
    try {
      const response = await API.post(
        "/auth/forgot-password",
        { email }
      );

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          "Unable to send reset link"
      );
    }
  }
);

export const resetPassword = createAsyncThunk(
  "auth/resetPassword",
  async ({ token, password }, { rejectWithValue }) => {
    try {
      const response = await API.post(
        `/auth/reset-password/${token}`,
        { password }
      );

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          "Password reset failed"
      );
    }
  }
);

const authSlice = createSlice({
  name: "auth",

  initialState: {
    user: storedUser,
    token: validToken,
    isAuthenticated: !!validToken,

    loading: false,
    error: null,

    signupLoading: false,
    signupError: null,

    forgotPasswordLoading: false,
    forgotPasswordError: null,
    forgotPasswordSuccess: null,

    resetPasswordLoading: false,
    resetPasswordError: null,
    resetPasswordSuccess: null,
  },

  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.loading = false;
      state.error = null;

      localStorage.removeItem("token");
      localStorage.removeItem("user");
    },

    clearSignupError: (state) => {
      state.signupError = null;
    },

    clearForgotPassword: (state) => {
      state.forgotPasswordError = null;
      state.forgotPasswordSuccess = null;
      state.forgotPasswordLoading = false;
    },

    clearResetPassword: (state) => {
      state.resetPasswordError = null;
      state.resetPasswordSuccess = null;
      state.resetPasswordLoading = false;
    },
  },

  extraReducers: (builder) => {
    builder

      
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.isAuthenticated = true;
      })

      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
      })

      // SIGNUP
      .addCase(signupUser.pending, (state) => {
        state.signupLoading = true;
        state.signupError = null;
      })

      .addCase(signupUser.fulfilled, (state) => {
        state.signupLoading = false;
        state.signupError = null;
      })

      .addCase(signupUser.rejected, (state, action) => {
        state.signupLoading = false;
        state.signupError = action.payload;
      })

      // FORGOT PASSWORD
      .addCase(forgotPassword.pending, (state) => {
        state.forgotPasswordLoading = true;
        state.forgotPasswordError = null;
        state.forgotPasswordSuccess = null;
      })

      .addCase(forgotPassword.fulfilled, (state, action) => {
        state.forgotPasswordLoading = false;
        state.forgotPasswordSuccess = action.payload.message;
      })

      .addCase(forgotPassword.rejected, (state, action) => {
        state.forgotPasswordLoading = false;
        state.forgotPasswordError = action.payload;
      })

      // RESET PASSWORD
      .addCase(resetPassword.pending, (state) => {
        state.resetPasswordLoading = true;
        state.resetPasswordError = null;
        state.resetPasswordSuccess = null;
      })

      .addCase(resetPassword.fulfilled, (state, action) => {
        state.resetPasswordLoading = false;
        state.resetPasswordSuccess = action.payload.message;
      })

      .addCase(resetPassword.rejected, (state, action) => {
        state.resetPasswordLoading = false;
        state.resetPasswordError = action.payload;
      });
  },
});

export const {
  logout,
  clearSignupError,
  clearForgotPassword,
  clearResetPassword,
} = authSlice.actions;

export default authSlice.reducer;
