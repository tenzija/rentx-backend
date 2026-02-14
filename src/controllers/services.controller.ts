import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/errors.js";
import { ServiceModel } from "../models/Service.js";
import { ethers } from "ethers";

export const createService = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");
  const { serviceType, title, description, providerAddress, pricing, published } = req.body;

  if (!ethers.isAddress(providerAddress)) throw new ApiError(400, "Invalid providerAddress");

  const created = await ServiceModel.create({
    createdBy: req.auth.userId,
    serviceType,
    title,
    description,
    providerAddress,
    pricing,
    published: Boolean(published),
    images: [],
  });

  res.status(201).json(created);
});

export const listServices = asyncHandler(async (req: Request, res: Response) => {
  const { serviceType } = req.query;
  const filter: any = { published: true };

  if (serviceType !== undefined) filter.serviceType = Number(serviceType);

  const services = await ServiceModel.find(filter).sort({ createdAt: -1 }).limit(50);
  res.json({ items: services });
});

export const getService = asyncHandler(async (req: Request, res: Response) => {
  const svc = await ServiceModel.findById(req.params.id);
  if (!svc) throw new ApiError(404, "Not found");
  res.json(svc);
});
