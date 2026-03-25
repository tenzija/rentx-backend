import mongoose from "mongoose";

export type ServiceType = 0 | 1 | 2 | 3 | 4;

const PricingSchema = new mongoose.Schema(
  {
    paymentToken: { type: String, required: true }, // "0x0" not allowed; use 0x000...000 for native
    amountPerUnit: { type: String, required: true }, // bigint as string
  },
  { _id: false }
);

const AddressSchema = new mongoose.Schema(
  {
    street: { type: String, required: true },
    houseNumber: { type: String, required: true },
    city: { type: String, default: null },
    state: { type: String, default: null },
    postalCode: { type: String, default: null },
    country: { type: String, default: null },
    formatted: { type: String, required: true },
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

    address: { type: AddressSchema, default: null },
    latitude: { type: Number, min: -90, max: 90, default: null },
    longitude: { type: Number, min: -180, max: 180, default: null },
    coordinates: {
      type: [Number],
      default: undefined,
      validate: {
        validator: (value: number[] | null | undefined) => {
          if (value === undefined || value === null) return true;
          if (!Array.isArray(value) || value.length !== 2) return false;

          const [longitude, latitude] = value;
          if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return false;

          return longitude >= -180 && longitude <= 180 && latitude >= -90 && latitude <= 90;
        },
        message: "coordinates must be [longitude, latitude]",
      },
    },
    geocodedAt: { type: Date, default: null },

    images: { type: [String], default: [] }, // stores B2 object keys (for example "services/1234-uuid.jpg")

    pricing: { type: [PricingSchema], default: [] },

    published: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export type ServiceDoc = mongoose.InferSchemaType<typeof ServiceSchema> & { _id: mongoose.Types.ObjectId };
export const ServiceModel = mongoose.model("Service", ServiceSchema);
