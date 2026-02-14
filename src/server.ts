import "dotenv/config";
import { createApp } from "./app.js";
import { connectMongo } from "./config/mongo.js";
import { loadEnv } from "./config/env.js";

const env = loadEnv();

await connectMongo(env.MONGO_URI);

const app = createApp();
app.listen(env.PORT, () => {
  console.log(`[api] listening on ${env.API_URL}`);
});
