import { Request } from "express";
import { Types } from "mongoose";

export type UserRole = "admin" | "member";
export type BookingStatus = "pending" | "approved" | "rejected";

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISlot {
  _id: Types.ObjectId;
  title: string;
  hostName: string;
  startAt: Date;
  capacity: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IBooking {
  _id: Types.ObjectId;
  slot: Types.ObjectId;
  user: Types.ObjectId;
  notes?: string;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthPayload {
  userId: string;
  role: UserRole;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}
