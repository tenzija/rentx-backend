import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/errors.js";
import { BookingModel } from "../models/Booking.js";

export const getMetadata = asyncHandler(async (req: Request, res: Response) => {
  const tokenId = Number(req.params.tokenId);
  if (!Number.isFinite(tokenId) || tokenId <= 0) throw new ApiError(400, "Invalid tokenId");

  // Best practice: your listener will populate tokenId -> booking doc.
  const booking = await BookingModel.findOne({ tokenId });

  if (!booking) throw new ApiError(404, "Metadata not found");

  const metadata = {
    name: `RentX Booking #${tokenId}`,
    description: "Service booking receipt NFT (RentX)",
    attributes: [
      { trait_type: "serviceType", value: booking.serviceType },
      { trait_type: "status", value: booking.status },
      { trait_type: "provider", value: booking.provider },
      { trait_type: "start", value: booking.start },
      { trait_type: "end", value: booking.end },
      { trait_type: "units", value: booking.units },
      { trait_type: "paymentToken", value: booking.paymentToken },
      { trait_type: "price", value: booking.price },
    ],
    properties: {
      offchainRef: booking.offchainRef,
      metadataHash: booking.metadataHash,
      bookingId: booking.bookingId,
    },
  };

  res.setHeader("Content-Type", "application/json");
  res.json(metadata);
});
