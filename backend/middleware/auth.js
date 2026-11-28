import jwt from "jsonwebtoken";
import { jwtSecret } from "../config/runtime.js";
import { isTokenBlacklisted } from "../utils/tokenBlacklist.js";
import { readDB } from "../utils/db.js";

export async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        error: "No authentication token provided",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        error: "Invalid authorization header",
      });
    }

    const revoked = await isTokenBlacklisted(token);
    if (revoked) {
      return res.status(401).json({ error: "Token revoked" });
    }

    const decoded = jwt.verify(token, jwtSecret);

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      error: "Token expired or invalid",
    });
  }
}

export function requireAdmin(req, res, next) {
  authenticateToken(req, res, () => {
    const account = req.user?.role === "admin" && readDB("users.json").find(({ id }) => id === req.user.id);
    if (account?.role !== "admin" || !account.emailVerified) {
      return res.status(403).json({
        error: "Admin access required",
      });
    }

    next();
  });
}

export async function optionalAuthenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      req.user = null;
      return next();
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      req.user = null;
      return next();
    }

    const revoked = await isTokenBlacklisted(token).catch(() => false);
    if (revoked) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, jwtSecret);
    req.user = decoded;
    return next();
  } catch (error) {
    req.user = null;
    return next();
  }
}
