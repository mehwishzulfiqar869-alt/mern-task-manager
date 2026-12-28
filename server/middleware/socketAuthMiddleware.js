
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const validToken = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(validToken.id).select("_id role");

    if (!user) {
      return next(new Error("User not found"));
    }

    socket.user = {
      id: user._id.toString(),
      role: user.role,
    };

    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
};

export default socketAuthMiddleware;

