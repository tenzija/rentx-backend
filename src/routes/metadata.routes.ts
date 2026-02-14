import { Router } from "express";
import * as C from "../controllers/metadata.controller.js";

export const metadataRoutes = Router();
metadataRoutes.get("/:tokenId", C.getMetadata);
