import "dotenv/config";
import { readDB, writeDB } from "../utils/db.js";

try {
  if (process.env.NODE_ENV === "production" && process.argv[3] !== "--allow-production") {
    throw new Error("Stop the API before granting production admin access and pass --allow-production.");
  }
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Usage: npm run admin:local -- account@example.com");

  const users = readDB("users.json");
  const user = users.find((account) => account.email?.toLowerCase() === email);
  if (!user?.emailVerified) throw new Error("Sign up and verify the account first.");

  if (user.role !== "admin") {
    user.role = "admin";
    user.updatedAt = new Date().toISOString();
    if (!writeDB("users.json", users)) throw new Error("Could not save the updated account.");
  }
  console.log("Admin access is ready. Sign in again to use it.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
