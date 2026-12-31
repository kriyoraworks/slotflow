import { Router, Request, Response, NextFunction } from "express";
import { Slot } from "../models/Slot.js";
import { redis } from "../config/redis.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const router = Router();
const SLOTS_CACHE_KEY = "slots:active";
const CACHE_TTL_SECONDS = 60;

// GET /api/slots (Public, Redis cached for 60s)
router.get(
  "/",
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const cached = await redis.get(SLOTS_CACHE_KEY);
      if (cached) {
        res.status(200).json({
          source: "redis",
          slots: JSON.parse(cached),
        });
        return;
      }

      const slots = await Slot.find({ isActive: true }).sort({ startAt: 1 });
      await redis.set(
        SLOTS_CACHE_KEY,
        JSON.stringify(slots),
        "EX",
        CACHE_TTL_SECONDS
      );

      res.status(200).json({
        source: "mongo",
        slots,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/slots (Admin only)
router.post(
  "/",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { title, hostName, startAt, capacity } = req.body;

      const slot = await Slot.create({
        title,
        hostName,
        startAt,
        capacity,
      });

      await redis.del(SLOTS_CACHE_KEY);
      res.status(201).json({ slot });
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/slots/:id (Admin only)
router.patch(
  "/:id",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { title, hostName, startAt, capacity, isActive } = req.body;

      const slot = await Slot.findByIdAndUpdate(
        req.params.id,
        { title, hostName, startAt, capacity, isActive },
        { new: true, runValidators: true }
      );

      if (!slot) {
        res.status(404).json({ message: "Slot not found" });
        return;
      }

      await redis.del(SLOTS_CACHE_KEY);
      res.status(200).json({ slot });
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/slots/:id (Admin only, soft-delete)
router.delete(
  "/:id",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const slot = await Slot.findByIdAndUpdate(
        req.params.id,
        { isActive: false },
        { new: true }
      );

      if (!slot) {
        res.status(404).json({ message: "Slot not found" });
        return;
      }

      await redis.del(SLOTS_CACHE_KEY);
      res.status(200).json({ message: "Slot deactivated", slot });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
