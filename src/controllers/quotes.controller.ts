import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as Quotes from "../services/quotes/quotes.service.js";

export const createQuote = asyncHandler(async (req: Request, res: Response) => {
  const result = await Quotes.createQuote(req.body);
  res.status(201).json(result);
});
