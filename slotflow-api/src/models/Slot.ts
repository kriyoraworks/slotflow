import mongoose, { Schema } from "mongoose";
import { ISlot } from "../types/index.js";

const slotSchema = new Schema<ISlot>(
  {
    title: {
      type: String,
      required: [true, "Slot title is required"],
      trim: true,
    },
    hostName: {
      type: String,
      required: [true, "Host name is required"],
      trim: true,
    },
    startAt: {
      type: Date,
      required: [true, "Start date and time is required"],
    },
    capacity: {
      type: Number,
      required: [true, "Capacity is required"],
      min: [1, "Capacity must be at least 1"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const Slot = mongoose.model<ISlot>("Slot", slotSchema);
