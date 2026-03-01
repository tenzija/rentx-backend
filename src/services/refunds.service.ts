import { ApiError } from "../utils/errors.js";
import { UserModel } from "../models/User.js";
import { BookingModel } from "../models/Booking.js";
import { RefundRequestModel, type RefundRequestStatus } from "../models/RefundRequest.js";

export type RefundDecision = "APPROVED" | "REJECTED";

function normalizeAddress(address: string) {
  return address.trim().toLowerCase();
}

export async function createRefundRequest(params: {
  userId: string;
  offchainRef: string;
  reason?: string;
}) {
  const user = await UserModel.findById(params.userId);
  if (!user) throw new ApiError(401, "Unauthorized");
  if (!user.wallet_address) throw new ApiError(400, "Set wallet_address before requesting a refund");

  const normalizedOffchainRef = params.offchainRef.toLowerCase();
  const booking = await BookingModel.findOne({ offchainRef: normalizedOffchainRef });
  if (!booking) throw new ApiError(404, "Booking not found");

  const userWallet = normalizeAddress(user.wallet_address);
  if (normalizeAddress(booking.recipient) !== userWallet) {
    throw new ApiError(403, "You can request refunds only for your own bookings");
  }

  if (booking.status === "REFUNDED") throw new ApiError(409, "Booking is already refunded");

  const approved = await RefundRequestModel.findOne({ booking: booking._id, status: "APPROVED" }).lean();
  if (approved) throw new ApiError(409, "Refund has already been approved for this booking");

  const reason = params.reason?.trim();

  try {
    const refundRequest = await RefundRequestModel.create({
      booking: booking._id,
      bookingOffchainRef: normalizedOffchainRef,
      customerUserId: user._id,
      customerWallet: userWallet,
      reason: reason ? reason : null,
      status: "PENDING",
    });

    return { refundRequest, booking };
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw new ApiError(409, "A pending refund request already exists for this booking");
    }
    throw error;
  }
}

export async function getRefundRequestsForCustomer(params: { userId: string }) {
  const items = await RefundRequestModel.find({ customerUserId: params.userId }).sort({ createdAt: -1 });
  return { items };
}

export async function getRefundRequestsForAdmin(params: {
  status?: RefundRequestStatus;
  offchainRef?: string;
  limit?: number;
}) {
  const filter: { status?: RefundRequestStatus; bookingOffchainRef?: string } = {};

  if (params.status) filter.status = params.status;
  if (params.offchainRef) filter.bookingOffchainRef = params.offchainRef.toLowerCase();

  const items = await RefundRequestModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(params.limit ?? 50);

  return { items };
}

export async function decideRefundRequest(params: {
  requestId: string;
  adminUserId: string;
  decision: RefundDecision;
  decisionNote?: string;
}) {
  const adminUser = await UserModel.findById(params.adminUserId).select("_id").lean();
  if (!adminUser) throw new ApiError(401, "Unauthorized");

  const refundRequest = await RefundRequestModel.findById(params.requestId);
  if (!refundRequest) throw new ApiError(404, "Refund request not found");
  if (refundRequest.status !== "PENDING") {
    throw new ApiError(409, `Refund request is already ${refundRequest.status.toLowerCase()}`);
  }

  const booking = await BookingModel.findById(refundRequest.booking);
  if (!booking) throw new ApiError(404, "Booking not found");

  refundRequest.status = params.decision;
  refundRequest.decidedByUserId = adminUser._id;
  refundRequest.decidedAt = new Date();
  refundRequest.decisionNote = params.decisionNote?.trim() || null;

  if (params.decision === "APPROVED") {
    booking.status = "REFUNDED";
    await booking.save();
  }

  await refundRequest.save();

  return { refundRequest, booking };
}
