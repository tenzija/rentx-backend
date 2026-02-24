import "dotenv/config";
import { createApp } from "./app.js";
import { connectMongo } from "./config/mongo.js";
import { loadEnv } from "./config/env.js";
// import dns from "dns";

const env = loadEnv();

// dns.setServers(["1.1.1.1", "8.8.8.8"]);
// if (typeof dns.setDefaultResultOrder === "function") {
//   dns.setDefaultResultOrder("ipv4first");
// }

await connectMongo(env.MONGO_URI);

const app = createApp();
app.listen(env.PORT, () => {
  console.log(`[api] listening on ${env.API_URL}`);
});
