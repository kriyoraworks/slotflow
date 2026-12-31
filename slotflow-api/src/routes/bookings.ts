import { Router, Response, NextFunction } from "express";
import { Booking } from "../models/Booking.js";
import { Slot } from "../models/Slot.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { AuthRequest } from "../types/index.js";

const router = Router();

// POST /api/bookings (Any authenticated user)
router.post(
  "/",
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { slotId, notes } = req.body;

      if (!slotId) {
        res.status(400).json({ message: "slotId is required" });
        return;
      }

      const slot = await Slot.findById(slotId);
      if (!slot || !slot.isActive) {
        res.status(404).json({ message: "Active slot not found" });
        return;
      }

      const booking = await Booking.create({
        slot: slot._id,
        user: req.user!.userId,
        notes,
        status: "pending",
      });

      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/bookings (Member sees own; Admin sees all)
router.get(
  "/",
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter =
        req.user!.role === "admin" ? {} : { user: req.user!.userId };

      const bookings = await Booking.find(filter)
        .populate("slot")
        .populate("user", "-password")
        .sort({ createdAt: -1 });

      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/bookings/:id/status (Admin only)
router.patch(
  "/:id/status",
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { status } = req.body;

      if (!["pending", "approved", "rejected"].includes(status)) {
        res.status(400).json({
          message: "Status must be 'pending', 'approved', or 'rejected'",
        });
        return;
      }

      const booking = await Booking.findByIdAndUpdate(
        req.params.id,
        { status },
        { new: true, runValidators: true }
      )
        .populate("slot")
        .populate("user", "-password");

      if (!booking) {
        res.status(404).json({ message: "Booking not found" });
        return;
      }

      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
