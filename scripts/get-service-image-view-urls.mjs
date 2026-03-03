import "dotenv/config";

const API_URL = process.env.API_URL || "http://localhost:4000";
const IMAGE_KEYS = process.env.SERVICE_IMAGE_KEYS
  ? process.env.SERVICE_IMAGE_KEYS.split(",").map((v) => v.trim()).filter(Boolean)
  : [
      "services/1772572057343-422bd847-a723-40fb-bedb-c9b918c71827.png",
      "services/1772572258359-c4e54dca-7cb6-43d6-bc69-2da4f3b2499f.png",
    ];

if (IMAGE_KEYS.length === 0) {
  console.error("No image keys provided. Set SERVICE_IMAGE_KEYS or edit script defaults.");
  process.exit(1);
}

const endpoint = `${API_URL}/api/services/images/view-urls`;

try {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageKeys: IMAGE_KEYS }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error(`Request failed: ${response.status}`);
    console.error(JSON.stringify(data, null, 2));
    process.exit(2);
  }

  const items = Array.isArray(data.items) ? data.items : [];
  console.log(`Generated ${items.length} signed view URL(s):`);
  for (const item of items) {
    console.log("");
    console.log(`key: ${item.key}`);
    console.log(`expiresAt: ${item.expiresAt}`);
    console.log(`viewUrl: ${item.viewUrl}`);
  }
} catch (err) {
  console.error(`Runtime error: ${err?.message || String(err)}`);
  process.exit(3);
}
