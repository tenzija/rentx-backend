import mongoose from "mongoose";

export type RefundRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

const RefundRequestSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
    bookingOffchainRef: { type: String, required: true, index: true },
    customerUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    customerWallet: { type: String, required: true },
    reason: { type: String, default: null },

    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      required: true,
      index: true,
    },

    decidedByUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    decisionNote: { type: String, default: null },
    decidedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

RefundRequestSchema.index(
  { booking: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "PENDING" } }
);

export type RefundRequestDoc = mongoose.InferSchemaType<typeof RefundRequestSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const RefundRequestModel = mongoose.model("RefundRequest", RefundRequestSchema);
