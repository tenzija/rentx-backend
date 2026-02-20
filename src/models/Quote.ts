import mongoose from "mongoose";

const LineItemSchema = new mongoose.Schema(
  {
    serviceType: { type: Number, required: true },
    start: { type: Number, required: true },
    end: { type: Number, required: true },
    units: { type: Number, required: true },
    provider: { type: String, required: true },
    price: { type: String, required: true }, // bigint string
    offchainRef: { type: String, required: true }, // bytes32
    metadataHash: { type: String, required: true }, // bytes32
    transferable: { type: Boolean, required: true },
    tokenId: { type: Number, default: null },
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
    bookingId: { type: String, required: true },
  },
  { _id: false }
);

const QuoteSchema = new mongoose.Schema(
  {
    payer: { type: String, index: true, required: true },
    recipient: { type: String, required: true },
    paymentToken: { type: String, required: true },

    totalAmount: { type: String, required: true }, // bigint string
    nonce: { type: String, required: true }, // bigint string
    expiresAt: { type: Number, required: true }, // unix seconds

    digest: { type: String, index: true, required: true }, // bytes32
    signature: { type: String, required: true },
    itemsHash: { type: String, required: true },

    items: { type: [LineItemSchema], required: true },

    usedTxHash: { type: String, default: null },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export type QuoteDoc = mongoose.InferSchemaType<typeof QuoteSchema> & { _id: mongoose.Types.ObjectId };
export const QuoteModel = mongoose.model("Quote", QuoteSchema);
