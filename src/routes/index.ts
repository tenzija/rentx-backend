import { Router } from "express";
import { authRoutes } from "./auth.routes.js";
import { servicesRoutes } from "./services.routes.js";
import { quotesRoutes } from "./quotes.routes.js";
import { metadataRoutes } from "./metadata.routes.js";
import { waitlistRoutes } from "./waitlist.routes.js";
import { refundsRoutes } from "./refunds.routes.js";
import { adminRoutes } from "./admin.routes.js";

export const routes = Router();

routes.use("/auth", authRoutes);
routes.use("/services", servicesRoutes);
routes.use("/quotes", quotesRoutes);
routes.use("/waitlist", waitlistRoutes);
routes.use("/refunds", refundsRoutes);
routes.use("/admin", adminRoutes);

// This must match the baseURI you set on ServiceBookingNFT
// Example baseURI: `${API_URL}/metadata/`
routes.use("/metadata", metadataRoutes);
