
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";

import {
  forgotPassword,
  clearForgotPassword,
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

const ForgotPassword = () => {
  const dispatch = useDispatch();

  const {
    forgotPasswordLoading,
    forgotPasswordError,
    forgotPasswordSuccess,
  } = useSelector((state) => state.auth);

  const [email, setEmail] = useState("");

  useEffect(() => {
    return () => {
      dispatch(clearForgotPassword());
    };
  }, [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();

    dispatch(forgotPassword(email));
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
            Forgot Password?
          </Typography>

          <Typography color="text.secondary" mt={1}>
            Enter your registered email address and
            we will send you a password reset link.
          </Typography>
        </Box>

        {forgotPasswordError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {forgotPasswordError}
          </Alert>
        )}

        {forgotPasswordSuccess && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {forgotPasswordSuccess}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            margin="normal"
          />

          <Button
            type="submit"
            fullWidth
            variant="contained"
            disabled={forgotPasswordLoading}
            sx={{ mt: 3, py: 1.3 }}
          >
            {forgotPasswordLoading ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              "Send Reset Link"
            )}
          </Button>
        </Box>

        <Box textAlign="center" mt={3}>
          <Typography>
            Remember your password?{" "}
            <Link to="/login">
              Back to Login
            </Link>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
};

export default ForgotPassword;
