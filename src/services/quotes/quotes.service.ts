import { ethers } from "ethers";
import { loadEnv } from "../../config/env.js";
import { managerWallet, provider, quoteSignerWallet } from "../../config/chain.js";
import { ApiError } from "../../utils/errors.js";
import { randomToken } from "../../utils/crypto.js";
import { ServiceModel } from "../../models/Service.js";
import { BookingModel } from "../../models/Booking.js";
import { QuoteModel } from "../../models/Quote.js";
import { signQuote, type LineItem, type Quote } from "./eip712.js";
import { v4 as uuidv4 } from "uuid";

const env = loadEnv();

const BOOKING_NFT_ABI = [
  "function setStatus(uint256 tokenId, uint8 newStatus) external",
] as const;

const ONCHAIN_STATUS: Record<string, number> = {
  PENDING: 0,
  CONFIRMED: 1,
  CANCELLED: 2,
  FULFILLED: 3,
  REFUNDED: 4,
};

function nowSeconds(): bigint {
  return BigInt(Math.floor(Date.now() / 1000));
}

function randomNonce(): bigint {
  // 256-bit nonce (random)
  const raw = randomToken(32); // base64url
  return BigInt(ethers.keccak256(ethers.toUtf8Bytes(raw)));
}

function bytes32FromString(s: string): string {
  return ethers.keccak256(ethers.toUtf8Bytes(s));
}

export async function createQuote(params: {
  payer: string;
  recipient: string;
  paymentToken: string;
  items: Array<{
    serviceId: string;
    start?: number;
    end?: number;
    units: number;
    transferable?: boolean;
  }>;
}) {
  if (!ethers.isAddress(params.payer)) throw new ApiError(400, "Invalid payer");
  if (!ethers.isAddress(params.recipient)) throw new ApiError(400, "Invalid recipient");
  if (!ethers.isAddress(params.paymentToken)) throw new ApiError(400, "Invalid paymentToken");

  const U32_MAX = 4_294_967_295n;
  const U64_MAX = 18_446_744_073_709_551_615n;

  function assertUInt32(n: number, field: string) {
    if (!Number.isSafeInteger(n) || n <= 0) throw new ApiError(400, `${field} must be a positive int`);
    if (BigInt(n) > U32_MAX) throw new ApiError(400, `${field} exceeds uint32`);
  }

  function assertUInt64(n: number, field: string) {
    if (!Number.isSafeInteger(n) || n < 0) throw new ApiError(400, `${field} must be a non-negative int`);
    // JS can’t safely represent > MAX_SAFE_INTEGER anyway; this guarantees BigInt(n) is faithful.
    if (n > Number.MAX_SAFE_INTEGER) throw new ApiError(400, `${field} exceeds JS safe integer range`);
    if (BigInt(n) > U64_MAX) throw new ApiError(400, `${field} exceeds uint64`);
  }

  const lineItems: LineItem[] = [];
  const lineItemsForDb: any[] = [];

  let total = 0n;

  for (const reqItem of params.items) {
    const svc = await ServiceModel.findById(reqItem.serviceId);
    if (!svc || !svc.published) throw new ApiError(404, "Service not found or not published");

    const priceEntry = svc.pricing.find(p => p.paymentToken.toLowerCase() === params.paymentToken.toLowerCase());
    if (!priceEntry) throw new ApiError(400, `Service has no price for token ${params.paymentToken}`);

    assertUInt32(reqItem.units, "units");
    if (reqItem.start !== undefined) assertUInt64(reqItem.start, "start");
    if (reqItem.end !== undefined) assertUInt64(reqItem.end, "end");

    const amountPerUnit = BigInt(priceEntry.amountPerUnit);
    const units = BigInt(reqItem.units);

    if (units <= 0n) throw new ApiError(400, "units must be > 0");

    const price = amountPerUnit * units;
    total += price;

    const bookingId = uuidv4();
    const offchainRef = bytes32FromString(bookingId);

    // Minimal metadata JSON (you can enrich it)
    const metadata = {
      name: `RentX Booking (${svc.title})`,
      description: svc.description,
      serviceType: svc.serviceType,
      provider: svc.providerAddress,
      start: reqItem.start ?? 0,
      end: reqItem.end ?? 0,
      units: reqItem.units,
      serviceId: svc._id.toString(),
      bookingId, // not on-chain; you can remove if you prefer
    };

    // Commitment
    const metadataHash = ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify(metadata)));

    await BookingModel.create({
      bookingId,
      offchainRef,
      metadataHash,
      serviceId: svc._id,
      serviceType: svc.serviceType,
      payer: params.payer,
      recipient: params.recipient,
      provider: svc.providerAddress,
      start: reqItem.start ?? 0,
      end: reqItem.end ?? 0,
      units: reqItem.units,
      paymentToken: params.paymentToken,
      price: price.toString(),
      status: "PENDING",
    });

    const transferable = reqItem.transferable ?? true;

    lineItems.push({
      serviceType: BigInt(svc.serviceType),
      start: BigInt(reqItem.start ?? 0),
      end: BigInt(reqItem.end ?? 0),
      units: BigInt(reqItem.units),
      provider: svc.providerAddress,
      price,
      offchainRef,
      metadataHash,
      transferable,
    });

    lineItemsForDb.push({
      serviceType: svc.serviceType,
      start: reqItem.start ?? 0,
      end: reqItem.end ?? 0,
      units: reqItem.units,
      provider: svc.providerAddress,
      price: price.toString(),
      offchainRef,
      metadataHash,
      transferable,
      serviceId: svc._id,
      bookingId,
    });
  }

  const nonce = randomNonce();
  const expiresAt = nowSeconds() + 10n * 60n; // 10 minutes

  const q: Quote = {
    payer: params.payer,
    recipient: params.recipient,
    paymentToken: params.paymentToken,
    totalAmount: total,
    nonce,
    expiresAt,
  };

  const { digest, signature, itemsHash } = await signQuote({
    wallet: quoteSignerWallet,
    chainId: BigInt(env.CHAIN_ID),
    verifyingContract: env.MARKETPLACE_ADDRESS,
    quote: q,
    items: lineItems,
  });

  const quoteDoc = await QuoteModel.create({
    payer: q.payer,
    recipient: q.recipient,
    paymentToken: q.paymentToken,
    totalAmount: q.totalAmount.toString(),
    nonce: q.nonce.toString(),
    expiresAt: Number(q.expiresAt),
    digest,
    signature,
    itemsHash,
    items: lineItemsForDb,
  });

  return {
    quoteId: quoteDoc._id.toString(),
    digest,
    signature,
    itemsHash,
    quote: {
      payer: q.payer,
      recipient: q.recipient,
      paymentToken: q.paymentToken,
      totalAmount: q.totalAmount.toString(),
      nonce: q.nonce.toString(),
      expiresAt: Number(q.expiresAt),
    },
    items: lineItemsForDb,
  };
}

export async function updateQuoteAndBookingByOffchainRef(params: {
  offchainRef: string;
  tokenId?: number;
  status?: string;
}) {
  const offchainRef = params.offchainRef.toLowerCase();

  const booking = await BookingModel.findOne({ offchainRef });
  if (!booking) throw new ApiError(404, "Booking not found for offchainRef");

  const update: { tokenId?: number; status?: string } = {};

  if (params.tokenId !== undefined) update.tokenId = params.tokenId;
  if (params.status !== undefined) update.status = params.status;

  if (Object.keys(update).length === 0) {
    throw new ApiError(400, "At least one updatable field is required");
  }

  if (update.status !== undefined) {
    if (!managerWallet) {
      throw new ApiError(500, "MANAGER_PRIVATE_KEY is not configured");
    }

    const normalizedStatus = update.status.toUpperCase();
    const onchainStatus = ONCHAIN_STATUS[normalizedStatus];
    if (onchainStatus === undefined) {
      throw new ApiError(400, "Invalid status value for on-chain update");
    }

    const tokenIdForStatusUpdate = update.tokenId ?? booking.tokenId;
    if (tokenIdForStatusUpdate === null || tokenIdForStatusUpdate === undefined) {
      throw new ApiError(400, "tokenId is required to update on-chain status");
    }

    const bookingNft = new ethers.Contract(env.BOOKING_NFT_ADDRESS, BOOKING_NFT_ABI, managerWallet.connect(provider));
    await bookingNft.setStatus(tokenIdForStatusUpdate, onchainStatus);

    update.status = normalizedStatus;
  }

  const updatedBooking = await BookingModel.findOneAndUpdate(
    { offchainRef },
    { $set: update },
    { returnDocument: 'after' }
  );

  if (update.tokenId !== undefined) {
    await QuoteModel.updateOne(
      { "items.offchainRef": offchainRef },
      {
        $set: { "items.$[item].tokenId": update.tokenId },
      },
      {
        arrayFilters: [{ "item.offchainRef": offchainRef }],
      }
    );
  }

  return {
    booking: updatedBooking,
  };
}

export async function getBoughtBookingsByRecipient(recipient: string) {
  if (!ethers.isAddress(recipient)) throw new ApiError(400, "Invalid recipient");

  const normalized = recipient.toLowerCase();
  const bookings = await BookingModel.find({ recipient: { $regex: `^${normalized}$`, $options: "i" } }).sort({ createdAt: -1 });

  return { recipient: normalized, bookings };
}

export async function getBoughtBookingsByProvider(providerAddress: string) {
  if (!ethers.isAddress(providerAddress)) throw new ApiError(400, "Invalid provider");

  const normalized = providerAddress.toLowerCase();
  const bookings = await BookingModel.find({ provider: { $regex: `^${normalized}$`, $options: "i" } }).sort({
    createdAt: -1,
  });

  return { provider: normalized, bookings };
}
