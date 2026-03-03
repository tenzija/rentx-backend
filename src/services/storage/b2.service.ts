import crypto from "node:crypto";
import { v4 as uuidv4 } from "uuid";
import { loadEnv } from "../../config/env.js";
import { ApiError } from "../../utils/errors.js";

const env = loadEnv();

const ALLOWED_CONTENT_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const EXT_BY_CONTENT_TYPE: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

function trimTrailingSlash(value: string): string {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

function encodeRfc3986(input: string): string {
  return encodeURIComponent(input).replace(/[!'()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

function encodePath(pathname: string): string {
  return pathname.split("/").map(encodeRfc3986).join("/");
}

function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data).digest();
}

function toAmzDate(date: Date): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = iso.slice(0, 8);
  return { amzDate: iso, dateStamp };
}

function ensureB2Config() {
  const missing = [
    ["B2_S3_ENDPOINT", env.B2_S3_ENDPOINT],
    ["B2_BUCKET", env.B2_BUCKET],
    ["B2_KEY_ID", env.B2_KEY_ID],
    ["B2_APPLICATION_KEY", env.B2_APPLICATION_KEY],
    ["B2_PUBLIC_BASE_URL", env.B2_PUBLIC_BASE_URL],
  ].filter(([, value]) => !value).map(([name]) => name);

  if (missing.length > 0) {
    throw new ApiError(500, "Backblaze B2 is not configured", { missing });
  }
}

function resolveB2Region(endpointHost: string): string {
  if (env.B2_REGION && env.B2_REGION.trim().length > 0) {
    return env.B2_REGION.trim();
  }

  const hostMatch = endpointHost.match(/^s3\.([a-z0-9-]+)\.backblazeb2\.com$/i);
  if (hostMatch) {
    return hostMatch[1];
  }

  throw new ApiError(500, "B2 region is not configured", {
    missing: ["B2_REGION"],
    hint: "Set B2_REGION or use endpoint format https://s3.<region>.backblazeb2.com",
  });
}

function getSigningKey(secretAccessKey: string, dateStamp: string, region: string): Buffer {
  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, "s3");
  return hmacSha256(kService, "aws4_request");
}

function canonicalQuery(params: Record<string, string>): string {
  return Object.entries(params)
    .sort(([aKey, aVal], [bKey, bVal]) => {
      if (aKey === bKey) return aVal.localeCompare(bVal);
      return aKey.localeCompare(bKey);
    })
    .map(([key, value]) => `${encodeRfc3986(key)}=${encodeRfc3986(value)}`)
    .join("&");
}

function extensionForContentType(contentType: string): string {
  const ext = EXT_BY_CONTENT_TYPE[contentType];
  if (!ext) throw new ApiError(400, "Unsupported image contentType");
  return ext;
}

function ensureAllowedContentType(contentType: string) {
  if (!ALLOWED_CONTENT_TYPES.has(contentType)) {
    throw new ApiError(400, "Unsupported image contentType");
  }
}

export function isValidServiceImageUrl(urlString: string): boolean {
  if (!env.B2_PUBLIC_BASE_URL) return false;
  const base = trimTrailingSlash(env.B2_PUBLIC_BASE_URL);
  return urlString.startsWith(`${base}/services/`);
}

export function createServiceImageUploadPresign(params: {
  contentType: string;
  keyPrefix?: string;
}) {
  ensureB2Config();
  ensureAllowedContentType(params.contentType);

  const now = new Date();
  const { amzDate, dateStamp } = toAmzDate(now);

  const endpoint = trimTrailingSlash(env.B2_S3_ENDPOINT!);
  const endpointUrl = new URL(endpoint);
  const host = endpointUrl.host;
  const region = resolveB2Region(host);

  const prefix = params.keyPrefix?.trim().replace(/^\/+|\/+$/g, "") || "services";
  const objectKey = `${prefix}/${Date.now()}-${uuidv4()}${extensionForContentType(params.contentType)}`;

  const canonicalUri = `/${encodePath(env.B2_BUCKET!)}/${encodePath(objectKey)}`;
  const expiresSeconds = Math.min(Math.max(env.B2_PRESIGN_TTL_SECONDS, 60), 3600);
  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;

  const queryParams: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${env.B2_KEY_ID!}/${credentialScope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(expiresSeconds),
    "X-Amz-SignedHeaders": "host",
  };

  const canonicalQueryString = canonicalQuery(queryParams);
  const canonicalHeaders = `host:${host}\n`;
  const signedHeaders = "host";
  const payloadHash = "UNSIGNED-PAYLOAD";
  const canonicalRequest = [
    "PUT",
    canonicalUri,
    canonicalQueryString,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = getSigningKey(env.B2_APPLICATION_KEY!, dateStamp, region);
  const signature = hmacSha256(signingKey, stringToSign).toString("hex");
  const signedQuery = `${canonicalQueryString}&X-Amz-Signature=${signature}`;

  return {
    key: objectKey,
    uploadUrl: `${endpoint}${canonicalUri}?${signedQuery}`,
    publicUrl: `${trimTrailingSlash(env.B2_PUBLIC_BASE_URL!)}/${objectKey}`,
    method: "PUT" as const,
    requiredHeaders: {
      "Content-Type": params.contentType,
    },
    expiresInSeconds: expiresSeconds,
  };
}

