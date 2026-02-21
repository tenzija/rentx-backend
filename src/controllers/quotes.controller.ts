import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as Quotes from "../services/quotes/quotes.service.js";

export const createQuote = asyncHandler(async (req: Request, res: Response) => {
  const result = await Quotes.createQuote(req.body);
  res.status(201).json(result);
});

export const updateQuoteAndBookingByOffchainRef = asyncHandler(async (req: Request, res: Response) => {
  const result = await Quotes.updateQuoteAndBookingByOffchainRef({
    offchainRef: String(req.params.offchainRef),
    tokenId: req.body.tokenId,
    status: req.body.status,
  });

  res.status(200).json(result);
});

export const getBoughtBookingsByRecipient = asyncHandler(async (req: Request, res: Response) => {
  const result = await Quotes.getBoughtBookingsByRecipient(String(req.params.recipient));
  res.status(200).json(result);
});

export const getBoughtBookingsByProvider = asyncHandler(async (req: Request, res: Response) => {
  const result = await Quotes.getBoughtBookingsByProvider(String(req.params.provider));
  res.status(200).json(result);
});
