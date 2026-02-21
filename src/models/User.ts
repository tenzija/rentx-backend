import mongoose from "mongoose";

export type UserRole = "CLIENT" | "CUSTOMER" | "ADMIN";

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, unique: true, index: true, lowercase: true, trim: true, required: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["CLIENT", "CUSTOMER", "ADMIN"], default: "CUSTOMER", required: true },
    emailVerified: { type: Boolean, default: false },
    wallet_address: { type: String, trim: true, default: null },

    emailVerifyTokenHash: { type: String, default: null },
    emailVerifyExpiresAt: { type: Date, default: null },

    passwordResetTokenHash: { type: String, default: null },
    passwordResetExpiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export type UserDoc = mongoose.InferSchemaType<typeof UserSchema> & { _id: mongoose.Types.ObjectId };
export const UserModel = mongoose.model("User", UserSchema);
