import { Request, Response, NextFunction } from "express";
import { redis } from "../config/redis.js";

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 10;

export const loginRateLimiter = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = `ratelimit:login:${ip}`;

    const current = await redis.incr(key);

    if (current === 1) {
      await redis.expire(key, WINDOW_SECONDS);
    }

    if (current > MAX_REQUESTS) {
      const ttl = await redis.ttl(key);
      res.status(429).json({
        message: `Too many login attempts. Try again in ${ttl > 0 ? ttl : WINDOW_SECONDS} seconds.`,
      });
      return;
    }

    next();
  } catch (error) {
    // If Redis has a transient issue, pass through instead of blocking login
    next(error);
  }
};
