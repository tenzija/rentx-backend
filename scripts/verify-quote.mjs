import "dotenv/config";
import { ethers } from "ethers";

const API_URL = process.env.API_URL ?? "http://localhost:4000";
const RPC_URL = process.env.CHAIN_RPC_URL ?? "http://127.0.0.1:8545";
const CHAIN_ID = BigInt(process.env.CHAIN_ID);
const MARKETPLACE = process.env.MARKETPLACE_ADDRESS;

if (!MARKETPLACE) throw new Error("Missing MARKETPLACE_ADDRESS");
if (!process.env.CHAIN_ID) throw new Error("Missing CHAIN_ID");

// const payer = process.env.TEST_PAYER;       // set in .env for convenience
// const recipient = process.env.TEST_RECIPIENT ?? payer;
// const paymentToken = process.env.TEST_PAYMENT_TOKEN; // must match pricing token
// const serviceId = process.env.TEST_SERVICE_ID;       // a Mongo service _id
// const units = Number(process.env.TEST_UNITS ?? "1");

const payer = "0xe0a4BE872F0d628e16871818f415C9fb62bA17A4";
const recipient = "0xe0a4BE872F0d628e16871818f415C9fb62bA17A4";
const paymentToken = "0x779877A7B0D9E8603169DdbD7836e478b4624789";
const serviceId = "69946e995354d27274e3b73e";
const units = Number("35000000");

if (!payer || !paymentToken || !serviceId) {
  throw new Error("Set TEST_PAYER, TEST_PAYMENT_TOKEN, TEST_SERVICE_ID in .env");
}

const quoteResp = await fetch(`${API_URL}/api/quotes`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    payer,
    recipient,
    paymentToken,
    items: [{ serviceId, units, start: 0, end: 0, transferable: true }],
  }),
});

const data = await quoteResp.json();
if (!quoteResp.ok) {
  console.error("Quote API error:", data);
  process.exit(1);
}

const domain = {
  name: "ServiceMarketplace",
  version: "1",
  chainId: CHAIN_ID,
  verifyingContract: MARKETPLACE,
};

const types = {
  Quote: [
    { name: "payer", type: "address" },
    { name: "recipient", type: "address" },
    { name: "paymentToken", type: "address" },
    { name: "totalAmount", type: "uint256" },
    { name: "nonce", type: "uint256" },
    { name: "expiresAt", type: "uint64" },
    { name: "itemsHash", type: "bytes32" },
  ],
};

const LINE_ITEM_TYPE =
  "LineItem(uint8 serviceType,uint64 start,uint64 end,uint32 units,address provider,uint256 price,bytes32 offchainRef,bytes32 metadataHash,bool transferable)";
const LINE_ITEM_TYPEHASH = ethers.keccak256(ethers.toUtf8Bytes(LINE_ITEM_TYPE));
const abi = ethers.AbiCoder.defaultAbiCoder();

function hashLineItem(it) {
  return ethers.keccak256(
    abi.encode(
      ["bytes32","uint8","uint64","uint64","uint32","address","uint256","bytes32","bytes32","bool"],
      [
        LINE_ITEM_TYPEHASH,
        BigInt(it.serviceType),
        BigInt(it.start),
        BigInt(it.end),
        BigInt(it.units),
        it.provider,
        BigInt(it.price),
        it.offchainRef,
        it.metadataHash,
        Boolean(it.transferable),
      ],
    ),
  );
}

function hashItems(items) {
  const hashes = items.map(hashLineItem);
  // Solidity: keccak256(abi.encodePacked(hashes)) — concat(hashes) matches packed bytes32[]
  return ethers.keccak256(ethers.concat(hashes));
}

const itemsHash = hashItems(
  data.items.map((it) => ({
    serviceType: it.serviceType,
    start: it.start ?? 0,
    end: it.end ?? 0,
    units: it.units,
    provider: it.provider,
    price: it.price,
    offchainRef: it.offchainRef,
    metadataHash: it.metadataHash,
    transferable: it.transferable,
  })),
);

const msg = {
  payer: data.quote.payer,
  recipient: data.quote.recipient,
  paymentToken: data.quote.paymentToken,
  totalAmount: BigInt(data.quote.totalAmount),
  nonce: BigInt(data.quote.nonce),
  expiresAt: BigInt(data.quote.expiresAt),
  itemsHash,
};

const computedDigest = ethers.TypedDataEncoder.hash(domain, types, msg);
const recovered = ethers.verifyTypedData(domain, types, msg, data.signature);

// Compare to on-chain quoteSigner()
const provider = new ethers.JsonRpcProvider(RPC_URL);
const marketplace = new ethers.Contract(
  MARKETPLACE,
  ["function quoteSigner() view returns (address)"],
  provider,
);
const onchainSigner = await marketplace.quoteSigner();

console.log("Digest matches backend:", computedDigest === data.digest);
console.log("Recovered signer:", recovered);
console.log("On-chain quoteSigner:", onchainSigner);
console.log("Signer matches on-chain:", recovered.toLowerCase() === onchainSigner.toLowerCase());
console.log("itemsHash:", itemsHash);
