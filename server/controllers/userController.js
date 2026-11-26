
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import sendEmail from "../utils/emailService.js";

const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailRegex.test(email);
};

const validatePassword = (password) => {
  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,}$/;

  return passwordRegex.test(password);
};

export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedName.length < 2) {
      return res.status(400).json({
        message: "Name must contain at least 2 characters",
      });
    }

    if (!validateEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address",
      });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        message:
          "Password must have at least 8 characters, one uppercase letter, one lowercase letter, one number and one special character",
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email is already registered",
      });
    }

    
    const hashedPassword = await bcrypt.hash(password, 10);
  
    const verificationToken = crypto.randomBytes(32).toString("hex");

    const hashedVerificationToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    const verificationExpires = new Date(
      Date.now() + 15 * 60 * 1000
    );

    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: hashedPassword,
      role: "user",
      isEmailVerified: false,
      emailVerificationToken: hashedVerificationToken,
      emailVerificationExpires: verificationExpires,
    });

    const verificationURL = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;

    await sendEmail({
      to: user.email,
      subject: "Verify your Task Manager email",
      html: `
        <h2>Welcome to Task Manager, ${user.name}!</h2>

        <p>Please verify your email address by clicking the link below:</p>

        <a href="${verificationURL}">
          Verify My Email
        </a>

        <p>This verification link expires in 15 minutes.</p>

        <p>If you did not create this account, please ignore this email.</p>
      `,
    });

    return res.status(201).json({
      message:
        "Account created successfully. Please check your email to verify your account.",
    });
  } catch (err) {
    console.error("Signup error:", err);

    if (err.code === 11000) {
      return res.status(409).json({
        message: "Email is already registered",
      });
    }

    return res.status(500).json({
      message: "Signup failed. Please try again.",
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password.trim()
    ) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!validateEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address",
      });
    }

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (user.isEmailVerified === false) {
      return res.status(403).json({
        message: "Please verify your email before logging in.",
      });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err);

    return res.status(500).json({
      message: "Login failed",
    });
  }
};



export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({
        message: "Verification token is missing.",
      });
    }

    // Step 1: Hash the token received from the email
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // Step 2: Find the user using the hashed token
    const user = await User.findOne({
      emailVerificationToken: hashedToken,
    });

    // Step 3: Check whether the token has already been used
    if (!user) {
      // A previous request may already have verified this account
      const alreadyVerified = await User.findOne({
        isEmailVerified: true,
      });

      if (alreadyVerified) {
        return res.status(200).json({
          message: "Email has already been verified. You can now log in.",
        });
      }

      console.log("PROBLEM: Verification token does not match MongoDB.");

      return res.status(400).json({
        message: "Verification token does not match.",
      });
    }

    // Step 4: Check token expiry
    if (
      !user.emailVerificationExpires ||
      user.emailVerificationExpires <= new Date()
    ) {
      console.log("PROBLEM: Verification token has expired.");

      return res.status(400).json({
        message: "Verification token has expired.",
      });
    }

    // Step 5: Verify email
    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;

    await user.save();

    console.log("SUCCESS: Email verified successfully.");

    return res.status(200).json({
      message: "Email verified successfully! You can now log in.",
    });

  } catch (err) {
    console.error("Email verification error:", err);

    return res.status(500).json({
      message: "Email verification failed. Please try again.",
    });
  }
};



export const resendVerificationEmail = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({
        message: "Email is required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        message: "Your email is already verified. Please log in.",
      });
    }

    // Generate a new verification token
    const verificationToken = crypto
      .randomBytes(32)
      .toString("hex");

    // Hash the token before saving it in MongoDB
    const hashedVerificationToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    // Give the new token 15 minutes
    user.emailVerificationToken = hashedVerificationToken;

    user.emailVerificationExpires = new Date(
      Date.now() + 15 * 60 * 1000
    );

    await user.save();

    // Create the verification URL
    const verificationURL = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;

    // Send a new email
    await sendEmail({
      to: user.email,
      subject: "Verify your Task Manager email",
      html: `
        <h2>Hello ${user.name}!</h2>

        <p>You requested a new email verification link.</p>

        <p>Please click below to verify your email:</p>

        <a href="${verificationURL}">
          Verify My Email
        </a>

        <p>This link expires in 15 minutes.</p>
      `,
    });

    return res.status(200).json({
      message: "A new verification email has been sent.",
    });
  } catch (err) {
    console.error("Resend verification error:", err);

    return res.status(500).json({
      message: "Could not send verification email. Please try again.",
    });
  }
};
