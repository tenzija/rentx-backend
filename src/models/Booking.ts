import mongoose from "mongoose";

const BookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, index: true, required: true }, // uuid
    offchainRef: { type: String, index: true, required: true }, // bytes32 hex string
    metadataHash: { type: String, required: true }, // bytes32 hex string

    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
    serviceType: { type: Number, required: true },

    payer: { type: String, required: true },
    recipient: { type: String, required: true },
    provider: { type: String, required: true },

    start: { type: Number, default: 0 },
    end: { type: Number, default: 0 },
    units: { type: Number, default: 1 },

    paymentToken: { type: String, required: true },
    price: { type: String, required: true }, // bigint string

    tokenId: { type: Number, default: null }, // once minted
    status: { type: String, default: "PENDING" }, // off-chain status
  },
  { timestamps: true }
);

export type BookingDoc = mongoose.InferSchemaType<typeof BookingSchema> & { _id: mongoose.Types.ObjectId };
export const BookingModel = mongoose.model("Booking", BookingSchema);
