
import express from "express";
import {
  signup,
  login,
  verifyEmail,
  resendVerificationEmail,
} from "../controllers/userController.js";

const router = express.Router();

router.get("/test", (req, res) => {
  res.send("Auth route is working!");
});

router.post("/signup", signup);
router.post("/login", login);
router.get("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerificationEmail);

export default router;
