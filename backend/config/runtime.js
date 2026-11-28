import "dotenv/config";
import { randomBytes } from "node:crypto";

const production = process.env.NODE_ENV === "production";
const configuredSecret = process.env.JWT_SECRET?.trim();
const isExampleSecret = [
  "harstream_super_secret_jwt_key_12345",
  "replace_with_a_long_random_secret_min_32_chars",
].includes(configuredSecret);

if (production && (!configuredSecret || configuredSecret.length < 32 || isExampleSecret)) {
  throw new Error("Set JWT_SECRET to a unique secret of at least 32 characters in production.");
}

export const jwtSecret = configuredSecret && !isExampleSecret
  ? configuredSecret
  : randomBytes(32).toString("hex");

const localOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "http://localhost:3000",
];

export const frontendOrigins = [
  ...(production ? [] : localOrigins),
  ...(process.env.FRONTEND_ORIGIN || "").split(",").map((origin) => origin.trim()).filter(Boolean),
];

export const publicBaseUrl = (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5001}`).replace(/\/+$/, "");
