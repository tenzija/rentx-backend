import mongoose from "mongoose";

const WaitlistSchema = new mongoose.Schema(
  {
    email: { type: String, unique: true, index: true, lowercase: true, trim: true, required: true },
  },
  { timestamps: true }
);

export type WaitlistDoc = mongoose.InferSchemaType<typeof WaitlistSchema> & { _id: mongoose.Types.ObjectId };
export const WaitlistModel = mongoose.model("Waitlist", WaitlistSchema);
