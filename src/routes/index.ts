import { Router } from "express";
import { authRoutes } from "./auth.routes.js";
import { servicesRoutes } from "./services.routes.js";
import { quotesRoutes } from "./quotes.routes.js";
import { metadataRoutes } from "./metadata.routes.js";

export const routes = Router();

routes.use("/auth", authRoutes);
routes.use("/services", servicesRoutes);
routes.use("/quotes", quotesRoutes);

// This must match the baseURI you set on ServiceBookingNFT
// Example baseURI: `${API_URL}/metadata/`
routes.use("/metadata", metadataRoutes);
