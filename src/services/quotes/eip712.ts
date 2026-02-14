import { ethers } from "ethers";

export type LineItem = {
  serviceType: bigint;    // uint8
  start: bigint;          // uint64
  end: bigint;            // uint64
  units: bigint;          // uint32
  provider: string;       // address
  price: bigint;          // uint256
  offchainRef: string;    // bytes32
  metadataHash: string;   // bytes32
  transferable: boolean;  // bool
};

export type Quote = {
  payer: string;
  recipient: string;
  paymentToken: string;
  totalAmount: bigint;
  nonce: bigint;
  expiresAt: bigint; // uint64 seconds
};

const LINE_ITEM_TYPE =
  "LineItem(uint8 serviceType,uint64 start,uint64 end,uint32 units,address provider,uint256 price,bytes32 offchainRef,bytes32 metadataHash,bool transferable)";
const QUOTE_TYPE =
  "Quote(address payer,address recipient,address paymentToken,uint256 totalAmount,uint256 nonce,uint64 expiresAt,bytes32 itemsHash)";

const LINE_ITEM_TYPEHASH = ethers.keccak256(ethers.toUtf8Bytes(LINE_ITEM_TYPE));
const abi = ethers.AbiCoder.defaultAbiCoder();

export function hashLineItem(item: LineItem): string {
  return ethers.keccak256(
    abi.encode(
      ["bytes32","uint8","uint64","uint64","uint32","address","uint256","bytes32","bytes32","bool"],
      [
        LINE_ITEM_TYPEHASH,
        item.serviceType,
        item.start,
        item.end,
        item.units,
        item.provider,
        item.price,
        item.offchainRef,
        item.metadataHash,
        item.transferable,
      ]
    )
  );
}

export function hashItems(items: LineItem[]): string {
  const hashes = items.map(hashLineItem);
  return ethers.keccak256(ethers.concat(hashes)); // abi.encodePacked(bytes32[])
}

export function signQuote(params: {
  wallet: ethers.Wallet;
  chainId: bigint;
  verifyingContract: string;
  quote: Quote;
  items: LineItem[];
}) {
  const itemsHash = hashItems(params.items);

  const domain = {
    name: "ServiceMarketplace",
    version: "1",
    chainId: params.chainId,
    verifyingContract: params.verifyingContract,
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

  const message = { ...params.quote, itemsHash };

  const digest = ethers.TypedDataEncoder.hash(domain, types, message);

  return params.wallet.signTypedData(domain, types, message).then((signature) => ({
    digest,
    signature,
    itemsHash,
  }));
}
