import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/errors.js";
import { ServiceModel } from "../models/Service.js";
import { ethers } from "ethers";
import {
  createServiceImageUploadPresign,
  createServiceImageViewPresign,
  normalizeServiceImageKey,
} from "../services/storage/b2.service.js";

function toSignedImageResponse(input: any) {
  const service = typeof input.toObject === "function" ? input.toObject() : input;
  const rawImages: string[] = Array.isArray(service.images) ? service.images : [];

  const imageKeys = rawImages
    .map((value: string) => normalizeServiceImageKey(value))
    .filter((value: string | null): value is string => Boolean(value));

  const imageViews = imageKeys.map((key: string) => createServiceImageViewPresign({ key }));
  const images = imageViews.map((item: { viewUrl: string }) => item.viewUrl);
  return { ...service, imageKeys, images, imageViews };
}

function getImageKeysFromBody(body: any): string[] {
  const refs = Array.isArray(body.imageKeys)
    ? body.imageKeys
    : Array.isArray(body.images)
      ? body.images
      : [];

  return refs.map((ref: string) => {
    const key = normalizeServiceImageKey(ref);
    if (!key) throw new ApiError(400, "Invalid image reference. Use upload presign endpoint key.");
    return key;
  });
}

export const createServiceImageUploadUrl = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");

  const { contentType } = req.body;
  const presigned = createServiceImageUploadPresign({ contentType, keyPrefix: "services" });
  res.status(201).json(presigned);
});

export const refreshServiceImageViewUrls = asyncHandler(async (req: Request, res: Response) => {
  const keys: string[] = Array.isArray(req.body.imageKeys) ? req.body.imageKeys : [];
  const expiresInSeconds = typeof req.body.expiresInSeconds === "number" ? req.body.expiresInSeconds : undefined;

  const normalizedKeys = keys.map((ref: string) => {
    const key = normalizeServiceImageKey(ref);
    if (!key) throw new ApiError(400, "Invalid image key");
    return key;
  });

  const dedupedKeys: string[] = Array.from(new Set(normalizedKeys));
  const items = dedupedKeys.map((key: string) => createServiceImageViewPresign({ key, expiresInSeconds }));
  res.json({ items });
});

export const createService = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");
  const { serviceType, title, description, providerAddress, pricing, published } = req.body;
  const imageKeys = getImageKeysFromBody(req.body);

  if (!ethers.isAddress(providerAddress)) throw new ApiError(400, "Invalid providerAddress");

  const created = await ServiceModel.create({
    createdBy: req.auth.userId,
    serviceType,
    title,
    description,
    providerAddress,
    pricing,
    published: Boolean(published),
    images: imageKeys,
  });

  res.status(201).json(toSignedImageResponse(created));
});

export const listServices = asyncHandler(async (req: Request, res: Response) => {
  const { serviceType } = req.query;
  const filter: any = { published: true };

  if (serviceType !== undefined) filter.serviceType = Number(serviceType);

  const services = await ServiceModel.find(filter).sort({ createdAt: -1 }).limit(50);
  res.json({ items: services.map(toSignedImageResponse) });
});

export const listMyServices = asyncHandler(async (req: Request, res: Response) => {
  if (!req.auth) throw new ApiError(401, "Unauthorized");

  const services = await ServiceModel.find({ createdBy: req.auth.userId }).sort({ createdAt: -1 }).limit(100);
  res.json({ items: services.map(toSignedImageResponse) });
});

export const getService = asyncHandler(async (req: Request, res: Response) => {
  const svc = await ServiceModel.findById(req.params.id);
  if (!svc) throw new ApiError(404, "Not found");
  res.json(toSignedImageResponse(svc));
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
  if (req.body.imageKeys !== undefined || req.body.images !== undefined) {
    svc.images = getImageKeysFromBody(req.body);
  }

  await svc.save();
  res.json(toSignedImageResponse(svc));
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
