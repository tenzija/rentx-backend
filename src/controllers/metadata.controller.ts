import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/errors.js";
import { BookingModel } from "../models/Booking.js";
import { ServiceModel } from "../models/Service.js";

function asFiniteNumber(value: unknown): number | null {
  if (typeof value !== "number") return null;
  if (!Number.isFinite(value)) return null;
  return value;
}

function getServiceCoordinates(service: {
  coordinates?: unknown;
  latitude?: unknown;
  longitude?: unknown;
}): {
  latitude: number | null;
  longitude: number | null;
  coordinates: [number, number] | null;
} {
  const schemaLatitude = asFiniteNumber(service.latitude);
  const schemaLongitude = asFiniteNumber(service.longitude);

  let coordinates: [number, number] | null = null;

  if (Array.isArray(service.coordinates) && service.coordinates.length === 2) {
    const longitude = asFiniteNumber(Number(service.coordinates[0]));
    const latitude = asFiniteNumber(Number(service.coordinates[1]));

    if (
      longitude !== null &&
      longitude >= -180 &&
      longitude <= 180 &&
      latitude !== null &&
      latitude >= -90 &&
      latitude <= 90
    ) {
      coordinates = [longitude, latitude];
    }
  }

  return {
    latitude: schemaLatitude ?? coordinates?.[1] ?? null,
    longitude: schemaLongitude ?? coordinates?.[0] ?? null,
    coordinates,
  };
}

type MetadataAttribute = {
  trait_type: string;
  value: string | number | boolean;
};

export const getMetadata = asyncHandler(async (req: Request, res: Response) => {
  const tokenId = Number(req.params.tokenId);
  if (!Number.isFinite(tokenId) || tokenId <= 0) throw new ApiError(400, "Invalid tokenId");

  // Best practice: your listener will populate tokenId -> booking doc.
  const booking = await BookingModel.findOne({ tokenId });

  if (!booking) throw new ApiError(404, "Metadata not found");

  const service = await ServiceModel.findById(booking.serviceId);
  const { latitude, longitude, coordinates } = service
    ? getServiceCoordinates(service)
    : { latitude: null, longitude: null, coordinates: null };

  const attributes: MetadataAttribute[] = [
    { trait_type: "serviceType", value: booking.serviceType },
    { trait_type: "status", value: booking.status },
    { trait_type: "provider", value: booking.provider },
    { trait_type: "start", value: booking.start },
    { trait_type: "end", value: booking.end },
    { trait_type: "units", value: booking.units },
    { trait_type: "paymentToken", value: booking.paymentToken },
    { trait_type: "price", value: booking.price },
  ];

  if (service?.title) attributes.push({ trait_type: "serviceTitle", value: service.title });
  if (service?.published !== undefined) attributes.push({ trait_type: "published", value: service.published });
  if (service?.address?.formatted) attributes.push({ trait_type: "location", value: service.address.formatted });
  if (latitude !== null) attributes.push({ trait_type: "latitude", value: latitude });
  if (longitude !== null) attributes.push({ trait_type: "longitude", value: longitude });

  const metadata = {
    name: service?.title ? `${service.title} Booking #${tokenId}` : `RentX Booking #${tokenId}`,
    description: service?.description || "Service booking receipt NFT (RentX)",
    attributes,
    properties: {
      offchainRef: booking.offchainRef,
      metadataHash: booking.metadataHash,
      bookingId: booking.bookingId,
      serviceId: booking.serviceId.toString(),
      location: {
        latitude,
        longitude,
        coordinates,
        geocodedAt: service?.geocodedAt ?? null,
      },
      service: service
        ? {
            id: service._id.toString(),
            title: service.title,
            description: service.description,
            serviceType: service.serviceType,
            providerAddress: service.providerAddress,
            published: service.published,
            pricing: service.pricing,
            address: service.address ?? null,
            imageKeys: Array.isArray(service.images) ? service.images : [],
          }
        : null,
    },
  };

  res.setHeader("Content-Type", "application/json");
  res.json(metadata);
});
