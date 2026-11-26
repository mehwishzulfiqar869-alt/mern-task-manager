
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  Container,
  Paper,
  Typography,
  Button,
  Alert,
  CircularProgress,
  Box,
} from "@mui/material";

import API from "../api/axios";

function VerifyEmail() {
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const verifyUserEmail = async () => {
      const token = searchParams.get("token");

      if (!token) {
        setError("Verification token is missing.");
        setLoading(false);
        return;
      }

      try {
        const response = await API.get(
          `/auth/verify-email?token=${encodeURIComponent(token)}`
        );

        setSuccess(response.data.message);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Email verification failed. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    verifyUserEmail();
  }, [searchParams]);

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Paper
          elevation={4}
          sx={{
            width: "100%",
            p: 4,
            borderRadius: 3,
            textAlign: "center",
          }}
        >
          <Typography
            variant="h4"
            fontWeight="bold"
            color="primary"
            gutterBottom
          >
            Task Manager
          </Typography>

          <Typography variant="h5" fontWeight="bold" sx={{ mb: 3 }}>
            Email Verification
          </Typography>

          {loading && (
            <>
              <CircularProgress />
              <Typography sx={{ mt: 2 }}>
                Verifying your email, please wait...
              </Typography>
            </>
          )}

          {!loading && success && (
            <>
              <Alert severity="success" sx={{ mb: 3 }}>
                {success}
              </Alert>

              <Button
                component={Link}
                to="/login"
                variant="contained"
                fullWidth
              >
                Go to Login
              </Button>
            </>
          )}

          {!loading && error && (
            <>
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>

              <Button
                component={Link}
                to="/login"
                variant="outlined"
                fullWidth
              >
                Go to Login
              </Button>
            </>
          )}
        </Paper>
      </Box>
    </Container>
  );
}

export default VerifyEmail;
