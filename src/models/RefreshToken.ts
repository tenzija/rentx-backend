import mongoose from "mongoose";

const RefreshTokenSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, required: true },
    tokenHash: { type: String, index: true, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    userAgent: { type: String, default: null },
    ip: { type: String, default: null },
  },
  { timestamps: true }
);

export type RefreshTokenDoc = mongoose.InferSchemaType<typeof RefreshTokenSchema> & { _id: mongoose.Types.ObjectId };
export const RefreshTokenModel = mongoose.model("RefreshToken", RefreshTokenSchema);
