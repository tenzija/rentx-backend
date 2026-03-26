import { loadEnv } from "../config/env.js";
import { ApiError } from "../utils/errors.js";

const env = loadEnv();

type AddressParts = {
  street: string;
  houseNumber: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
};

type NormalizedAddressParts = {
  street: string;
  houseNumber: string;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
};

type NominatimSearchResult = {
  lat: string;
  lon: string;
  display_name?: string;
};

export type GeocodedAddress = NormalizedAddressParts & {
  formatted: string;
  latitude: number;
  longitude: number;
  coordinates: [number, number];
  geocodedAt: Date;
};

function normalizeOptional(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function normalizeAddressParts(input: AddressParts | null | undefined): NormalizedAddressParts {
  if (!input || typeof input !== "object") {
    throw new ApiError(400, "address is required");
  }

  const street = input.street.trim();
  const houseNumber = input.houseNumber.trim();

  if (!street) throw new ApiError(400, "street is required");
  if (!houseNumber) throw new ApiError(400, "houseNumber is required");

  return {
    street,
    houseNumber,
    city: normalizeOptional(input.city),
    state: normalizeOptional(input.state),
    postalCode: normalizeOptional(input.postalCode),
    country: normalizeOptional(input.country),
  };
}

function parseCoordinate(raw: string, min: number, max: number): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new ApiError(502, "Geocoding service returned invalid coordinates");
  }
  return value;
}

export async function geocodeAddress(input: AddressParts | null | undefined): Promise<GeocodedAddress> {
  const normalized = normalizeAddressParts(input);
  const line = `${normalized.houseNumber} ${normalized.street}`.trim();
  const query = [
    line,
    normalized.city,
    normalized.state,
    normalized.postalCode,
    normalized.country,
  ]
    .filter((part): part is string => Boolean(part))
    .join(", ");

  const searchParams = new URLSearchParams({
    q: query,
    format: "jsonv2",
    limit: "1",
    addressdetails: "1",
  });
  const url = `${env.GEOCODING_BASE_URL.replace(/\/+$/, "")}/search?${searchParams.toString()}`;

  let response: globalThis.Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": env.GEOCODING_USER_AGENT,
      },
      signal: AbortSignal.timeout(env.GEOCODING_TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(502, "Geocoding provider is unavailable");
  }

  if (!response.ok) {
    throw new ApiError(502, "Failed to geocode address");
  }

  const payload = (await response.json()) as NominatimSearchResult[];
  if (!Array.isArray(payload) || payload.length === 0) {
    throw new ApiError(400, "Could not resolve coordinates for this address");
  }

  const first = payload[0];
  const latitude = parseCoordinate(first.lat, -90, 90);
  const longitude = parseCoordinate(first.lon, -180, 180);

  return {
    ...normalized,
    formatted: first.display_name?.trim() || query,
    latitude,
    longitude,
    coordinates: [longitude, latitude],
    geocodedAt: new Date(),
  };
}
