
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const isProd = process.env.NODE_ENV === "production";
const cookieOptions = {
  httpOnly: true,
  sameSite: isProd ? "none" : "lax",
  secure: isProd,
  maxAge: 7 * 24 * 60 * 60 * 1000
};

function issueToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

function sendAuthResponse(res, status, message, user) {
  const token = issueToken(user);
  res.cookie("token", token, cookieOptions);
  return res.status(status).json({
    message,
    token,
    user: serializeUser(user)
  });
}

// REGISTER / SIGNUP
export async function signup(req, res, next) {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Name, email and password are required"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters"
      });
    }

    const exists = await User.findOne({
      email: email.toLowerCase()
    });

    if (exists) {
      return res.status(409).json({
        message: "Email is already registered"
      });
    }

    const hashed = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashed
    });

    return sendAuthResponse(res, 201, "Registered successfully!", user);

  } catch (err) {
    next(err);
  }
}

// LOGIN
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      email: email?.toLowerCase()
    }).select("+password");

    if (!user || !(await bcrypt.compare(password || "", user.password))) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    return sendAuthResponse(res, 200, "Login successfully!", user);

  } catch (err) {
    next(err);
  }
}

// LOGOUT
export function logout(_req, res) {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd
  });

  res.json({
    message: "Logged out successfully!"
  });
}

// GET CURRENT USER
export function me(req, res) {
  res.json({
    message: "User details fetched successfully!",
    user: serializeUser(req.user)
  });
}
