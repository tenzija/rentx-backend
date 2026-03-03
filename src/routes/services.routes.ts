import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import * as C from "../controllers/services.controller.js";

export const servicesRoutes = Router();

const OBJECT_ID = /^[a-fA-F0-9]{24}$/;
const ADDRESS = /^0x[a-fA-F0-9]{40}$/;

const pricingItemSchema = z.object({
  paymentToken: z.string().regex(ADDRESS),
  amountPerUnit: z.string().regex(/^\d+$/),
});

const allowedImageContentTypes = ["image/jpeg", "image/png", "image/webp"] as const;
const imageRefSchema = z.string().min(1).max(2048);

const createServiceBodySchema = z.object({
  serviceType: z.coerce.number().int().min(0).max(4),
  title: z.string().min(3),
  description: z.string().min(10),
  providerAddress: z.string().regex(ADDRESS),
  pricing: z.array(pricingItemSchema).min(1),
  published: z.boolean().optional(),
  imageKeys: z.array(imageRefSchema).max(8).optional(),
  images: z.array(imageRefSchema).max(8).optional(),
});

const createUploadUrlBodySchema = z.object({
  contentType: z.enum(allowedImageContentTypes),
});

const refreshViewUrlsBodySchema = z.object({
  imageKeys: z.array(imageRefSchema).min(1).max(50),
  expiresInSeconds: z.coerce.number().int().min(60).max(3600).optional(),
});

servicesRoutes.get("/", C.listServices);
servicesRoutes.get("/me", requireAuth, requireRole("CLIENT", "ADMIN"), C.listMyServices);
servicesRoutes.get("/:id", C.getService);
servicesRoutes.post(
  "/uploads/presign",
  requireAuth,
  requireRole("CLIENT", "ADMIN"),
  validate(z.object({ body: createUploadUrlBodySchema })),
  C.createServiceImageUploadUrl
);
servicesRoutes.post(
  "/images/view-urls",
  validate(z.object({ body: refreshViewUrlsBodySchema })),
  C.refreshServiceImageViewUrls
);

servicesRoutes.post(
  "/",
  requireAuth,
  requireRole("CLIENT", "ADMIN"),
  validate(z.object({ body: createServiceBodySchema })),
  C.createService
);

servicesRoutes.patch(
  "/:id",
  requireAuth,
  requireRole("CLIENT", "ADMIN"),
  validate(z.object({
    params: z.object({
      id: z.string().regex(OBJECT_ID),
    }),
    body: z.object({
      serviceType: z.number().int().min(0).max(4).optional(),
      title: z.string().min(3).optional(),
      description: z.string().min(10).optional(),
      providerAddress: z.string().regex(ADDRESS).optional(),
      pricing: z.array(pricingItemSchema).min(1).optional(),
      published: z.boolean().optional(),
      imageKeys: z.array(imageRefSchema).max(8).optional(),
      images: z.array(imageRefSchema).max(8).optional(),
    }).refine(body => Object.values(body).some(value => value !== undefined), {
      message: "Provide at least one field to update",
    }),
  })),
  C.updateService
);

servicesRoutes.delete(
  "/:id",
  requireAuth,
  requireRole("CLIENT", "ADMIN"),
  validate(z.object({
    params: z.object({
      id: z.string().regex(OBJECT_ID),
    }),
  })),
  C.deleteService
);
