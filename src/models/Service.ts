import mongoose from "mongoose";

export type ServiceType = 0 | 1 | 2 | 3 | 4;

const PricingSchema = new mongoose.Schema(
  {
    paymentToken: { type: String, required: true }, // "0x0" not allowed; use 0x000...000 for native
    amountPerUnit: { type: String, required: true }, // bigint as string
  },
  { _id: false }
);

const ServiceSchema = new mongoose.Schema(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, required: true },

    serviceType: { type: Number, enum: [0, 1, 2, 3, 4], index: true, required: true },

    title: { type: String, required: true },
    description: { type: String, required: true },

    providerAddress: { type: String, required: true }, // payout address in marketplace pending[]

    images: { type: [String], default: [] }, // stores B2 object keys (for example "services/1234-uuid.jpg")

    pricing: { type: [PricingSchema], default: [] },

    published: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export type ServiceDoc = mongoose.InferSchemaType<typeof ServiceSchema> & { _id: mongoose.Types.ObjectId };
export const ServiceModel = mongoose.model("Service", ServiceSchema);
