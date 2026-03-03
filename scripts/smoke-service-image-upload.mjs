import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import jwt from "jsonwebtoken";

const API_URL = process.env.API_URL || "http://localhost:4000";
const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
const TEST_USER_ID = process.env.SMOKE_USER_ID || "64b000000000000000000001";
const PROVIDER_ADDRESS = process.env.SMOKE_PROVIDER_ADDRESS
  || process.env.BOOKING_NFT_ADDRESS
  || process.env.MARKETPLACE_ADDRESS
  || "0x5864248c525afee6afd490db9adbb016fe0ace0f";
const CLEANUP_SERVICE = process.env.SMOKE_CLEANUP_SERVICE !== "false";
const IMAGE_PATH = process.env.SMOKE_IMAGE_PATH;

function assertRequiredEnv() {
  if (!JWT_ACCESS_SECRET) {
    throw new Error("Missing JWT_ACCESS_SECRET in environment");
  }
}

function createAccessToken() {
  return jwt.sign(
    { role: "CLIENT", emailVerified: true },
    JWT_ACCESS_SECRET,
    { subject: TEST_USER_ID, expiresIn: "30m" }
  );
}

function isEthAddress(value) {
  return /^0x[a-fA-F0-9]{40}$/.test(value);
}

async function getImageInput() {
  if (!IMAGE_PATH) {
    // 1x1 transparent PNG
    return {
      contentType: "image/png",
      bytes: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO6JkR8AAAAASUVORK5CYII=",
        "base64"
      ),
      source: "embedded 1x1 png",
    };
  }

  const absolute = path.resolve(IMAGE_PATH);
  const ext = path.extname(absolute).toLowerCase();
  const contentTypeByExt = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
  };
  const contentType = contentTypeByExt[ext];
  if (!contentType) {
    throw new Error(`Unsupported extension for SMOKE_IMAGE_PATH: ${ext}`);
  }

  const bytes = await fs.readFile(absolute);
  return { contentType, bytes, source: absolute };
}

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  const json = await res.json().catch(() => ({}));
  return { res, json };
}

function log(step, ok, detail = "") {
  const prefix = ok ? "PASS" : "FAIL";
  const suffix = detail ? ` :: ${detail}` : "";
  console.log(`${prefix} ${step}${suffix}`);
}

async function main() {
  assertRequiredEnv();
  if (!isEthAddress(PROVIDER_ADDRESS)) {
    throw new Error(`Invalid provider address: ${PROVIDER_ADDRESS}`);
  }

  const token = createAccessToken();
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const image = await getImageInput();
  console.log(`Using image source: ${image.source}`);

  let createdServiceId = null;
  let uploadedKey = null;

  const { res: presignRes, json: presignJson } = await fetchJson(`${API_URL}/api/services/uploads/presign`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ contentType: image.contentType }),
  });
  if (!presignRes.ok) {
    log("presign", false, `status ${presignRes.status} ${JSON.stringify(presignJson)}`);
    process.exit(2);
  }
  uploadedKey = presignJson.key;
  log("presign", true, `key ${uploadedKey}`);

  const uploadRes = await fetch(presignJson.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": image.contentType },
    body: image.bytes,
  });
  if (!uploadRes.ok) {
    const text = await uploadRes.text().catch(() => "");
    log("upload_put", false, `status ${uploadRes.status} body ${text.slice(0, 180)}`);
    process.exit(3);
  }
  log("upload_put", true, `status ${uploadRes.status}`);

  const createPayload = {
    serviceType: 0,
    title: `Upload smoke ${Date.now()}`,
    description: "Smoke test for service image upload using private Backblaze B2 flow.",
    providerAddress: PROVIDER_ADDRESS,
    pricing: [
      {
        paymentToken: "0x1111111111111111111111111111111111111111",
        amountPerUnit: "1000000000000000000",
      },
    ],
    published: true,
    imageKeys: [uploadedKey],
  };

  const { res: createRes, json: createJson } = await fetchJson(`${API_URL}/api/services`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify(createPayload),
  });
  if (!createRes.ok) {
    log("create_service", false, `status ${createRes.status} ${JSON.stringify(createJson)}`);
    process.exit(4);
  }
  createdServiceId = createJson._id || createJson.id;
  log("create_service", true, `id ${createdServiceId}`);

  const { res: refreshRes, json: refreshJson } = await fetchJson(`${API_URL}/api/services/images/view-urls`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageKeys: [uploadedKey] }),
  });
  if (!refreshRes.ok) {
    log("refresh_view_urls", false, `status ${refreshRes.status} ${JSON.stringify(refreshJson)}`);
    process.exit(5);
  }
  const refreshItem = Array.isArray(refreshJson.items) ? refreshJson.items[0] : null;
  log(
    "refresh_view_urls",
    Boolean(refreshItem?.viewUrl && refreshItem?.expiresAt),
    refreshItem ? `expiresAt ${refreshItem.expiresAt}` : "missing item"
  );

  if (CLEANUP_SERVICE && createdServiceId) {
    const deleteRes = await fetch(`${API_URL}/api/services/${createdServiceId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    log("cleanup_service", deleteRes.status === 204, `status ${deleteRes.status}`);
  } else {
    console.log("Skipping service cleanup (SMOKE_CLEANUP_SERVICE=false)");
  }

  console.log("");
  console.log("Summary:");
  console.log(`- uploadedKey: ${uploadedKey}`);
  console.log(`- createdServiceId: ${createdServiceId || "(none)"}`);
  console.log("- note: object remains in bucket unless explicitly deleted");
}

main().catch((err) => {
  console.error(`FAIL runtime :: ${err?.message || String(err)}`);
  process.exit(1);
});
