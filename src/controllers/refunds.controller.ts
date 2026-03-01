import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/errors.js";
import * as Refunds from "../services/refunds.service.js";

export const createRefundRequest = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");

  const result = await Refunds.createRefundRequest({
    userId: req.auth.userId,
    offchainRef: String(req.body.offchainRef),
    reason: req.body.reason === undefined ? undefined : String(req.body.reason),
  });

  res.status(201).json(result);
});

export const getMyRefundRequests = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");

  const result = await Refunds.getRefundRequestsForCustomer({ userId: req.auth.userId });
  res.status(200).json(result);
});

export const listRefundRequests = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit !== undefined ? Number(req.query.limit) : undefined;

  const result = await Refunds.getRefundRequestsForAdmin({
    status: req.query.status as "PENDING" | "APPROVED" | "REJECTED" | undefined,
    offchainRef: req.query.offchainRef as string | undefined,
    limit,
  });

  res.status(200).json(result);
});

export const decideRefundRequest = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");

  const result = await Refunds.decideRefundRequest({
    requestId: String(req.params.id),
    adminUserId: req.auth.userId,
    decision: req.body.decision,
    decisionNote: req.body.decisionNote === undefined ? undefined : String(req.body.decisionNote),
  });

  res.status(200).json(result);
});
