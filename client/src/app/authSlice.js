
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
} catch  {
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
      });
  },
});

export const { logout, clearSignupError } = authSlice.actions;

export default authSlice.reducer;
