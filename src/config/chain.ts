import { ethers } from "ethers";
import { loadEnv } from "./env.js";

const env = loadEnv();

export const provider = new ethers.JsonRpcProvider(env.CHAIN_RPC_URL, env.CHAIN_ID);

export const quoteSignerWallet = new ethers.Wallet(env.QUOTE_SIGNER_PRIVATE_KEY, provider);

// Optional manager wallet for bookingNFT.setStatus, etc.
export const managerWallet = env.MANAGER_PRIVATE_KEY ? new ethers.Wallet(env.MANAGER_PRIVATE_KEY, provider) : null;
