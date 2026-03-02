import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/errors.js";
import { ServiceModel } from "../models/Service.js";
import { ethers } from "ethers";
import { createServiceImageUploadPresign, isValidServiceImageUrl } from "../services/storage/r2.service.js";

export const createServiceImageUploadUrl = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");

  const { contentType } = req.body;
  const presigned = createServiceImageUploadPresign({ contentType, keyPrefix: "services" });
  res.status(201).json(presigned);
});

export const createService = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");
  const { serviceType, title, description, providerAddress, pricing, published } = req.body;
  const images = Array.isArray(req.body.images) ? req.body.images : [];

  if (!ethers.isAddress(providerAddress)) throw new ApiError(400, "Invalid providerAddress");
  if (images.some((url: string) => !isValidServiceImageUrl(url))) {
    throw new ApiError(400, "Invalid image URL. Use presigned uploads endpoint.");
  }

  const created = await ServiceModel.create({
    createdBy: req.auth.userId,
    serviceType,
    title,
    description,
    providerAddress,
    pricing,
    published: Boolean(published),
    images,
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

export const listMyServices = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");

  const services = await ServiceModel.find({ createdBy: req.auth.userId }).sort({ createdAt: -1 }).limit(100);
  res.json({ items: services });
});

export const getService = asyncHandler(async (req: Request, res: Response) => {
  const svc = await ServiceModel.findById(req.params.id);
  if (!svc) throw new ApiError(404, "Not found");
  res.json(svc);
});

export const updateService = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");

  const svc = await ServiceModel.findById(req.params.id);
  if (!svc) throw new ApiError(404, "Not found");

  const isOwner = svc.createdBy.toString() === req.auth.userId;
  const isAdmin = req.auth.role === "ADMIN";
  if (!isOwner && !isAdmin) throw new ApiError(403, "Forbidden");

  const { serviceType, title, description, providerAddress, pricing, published } = req.body;

  if (providerAddress !== undefined && !ethers.isAddress(providerAddress)) {
    throw new ApiError(400, "Invalid providerAddress");
  }

  if (serviceType !== undefined) svc.serviceType = serviceType;
  if (title !== undefined) svc.title = title;
  if (description !== undefined) svc.description = description;
  if (providerAddress !== undefined) svc.providerAddress = providerAddress;
  if (pricing !== undefined) svc.pricing = pricing;
  if (published !== undefined) svc.published = published;

  await svc.save();
  res.json(svc);
});

export const deleteService = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");

  const svc = await ServiceModel.findById(req.params.id);
  if (!svc) throw new ApiError(404, "Not found");

  const isOwner = svc.createdBy.toString() === req.auth.userId;
  const isAdmin = req.auth.role === "ADMIN";
  if (!isOwner && !isAdmin) throw new ApiError(403, "Forbidden");

  await svc.deleteOne();
  res.status(204).send();
});
