import dotenv from "dotenv";

dotenv.config();

const requiredEnv = ["MONGO_URI", "REDIS_URL", "JWT_SECRET"] as const;

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const env = {
  PORT: Number(process.env.PORT) || 4000,
  MONGO_URI: process.env.MONGO_URI as string,
  REDIS_URL: process.env.REDIS_URL as string,
  JWT_SECRET: process.env.JWT_SECRET as string,
  ALLOW_ADMIN_SIGNUP: process.env.ALLOW_ADMIN_SIGNUP === "true",
};
