
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";

import {
  resetPassword,
  clearResetPassword,
} from "../app/authSlice";

import {
  Container,
  Paper,
  Box,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
} from "@mui/material";

function ResetPassword() {
  const dispatch = useDispatch();
  const { token } = useParams();
  const navigate = useNavigate();

  const {
    resetPasswordLoading,
    resetPasswordError,
    resetPasswordSuccess,
  } = useSelector((state) => state.auth);

  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    dispatch(clearResetPassword());

    return () => {
      dispatch(clearResetPassword());
    };
  }, [dispatch]);

  useEffect(() => {
    if (resetPasswordSuccess) {
      const timer = setTimeout(() => {
        navigate("/login");
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [resetPasswordSuccess, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const validatePassword = (password) => {
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,}$/;

    return passwordRegex.test(password);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};

    if (!formData.password) {
      newErrors.password = "New password is required";
    } else if (!validatePassword(formData.password)) {
      newErrors.password =
        "Password must have 8 characters, uppercase, lowercase, number and special character";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword =
        "Please confirm your password";
    } else if (
      formData.password !== formData.confirmPassword
    ) {
      newErrors.confirmPassword =
        "Passwords do not match";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    try {
      await dispatch(
        resetPassword({
          token,
          password: formData.password,
        })
      ).unwrap();

      setFormData({
        password: "",
        confirmPassword: "",
      });
    } catch (error) {
      console.error("Password reset failed:", error);
    }
  };

  return (
    <Container maxWidth="sm">
      <Paper
        elevation={4}
        sx={{
          mt: 10,
          p: 4,
          borderRadius: 3,
        }}
      >
        <Box textAlign="center" mb={3}>
          <Typography variant="h4" fontWeight="bold">
            Reset Password
          </Typography>

          <Typography color="text.secondary" mt={1}>
            Enter your new password below.
          </Typography>
        </Box>

        {resetPasswordError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {resetPasswordError}
          </Alert>
        )}

        {resetPasswordSuccess && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Password reset successfully! Redirecting you to login...
          </Alert>
        )}

        {!resetPasswordSuccess && (
          <Box component="form" onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="New Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              margin="normal"
              error={Boolean(errors.password)}
              helperText={errors.password}
            />

            <TextField
              fullWidth
              label="Confirm New Password"
              name="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              margin="normal"
              error={Boolean(errors.confirmPassword)}
              helperText={errors.confirmPassword}
            />

            <Button
              fullWidth
              type="submit"
              variant="contained"
              disabled={resetPasswordLoading}
              sx={{ mt: 3, py: 1.5 }}
            >
              {resetPasswordLoading ? (
                <CircularProgress
                  size={24}
                  color="inherit"
                />
              ) : (
                "Reset Password"
              )}
            </Button>
          </Box>
        )}
      </Paper>
    </Container>
  );
}

export default ResetPassword;
