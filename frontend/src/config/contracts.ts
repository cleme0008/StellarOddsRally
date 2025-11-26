// StellarAuction contract configuration
const DEPLOYED_ADDRESS = "0x5df59C1C2B910d02751c0803B0687643EE60e817" as const;
const envAddress = (import.meta as any).env?.VITE_STELLAR_AUCTION_ADDRESS as `0x${string}` | undefined;
export const STELLAR_AUCTION_ADDRESS =
  envAddress && envAddress.startsWith("0x")
    ? envAddress
    : (DEPLOYED_ADDRESS as `0x${string}`);

// Auction status enum (matching contract)
export enum AuctionStatus {
  Active = 0,
  Ended = 1,
  Revealing = 2,
  Settled = 3,
  Cancelled = 4,
}

// Contract ABI - extracted from artifacts/contracts/StellarAuction.sol/StellarAuction.json
export const STELLAR_AUCTION_ABI = [
  {
    inputs: [],
    name: "AlreadyBid",
    type: "error"
  },
  {
    inputs: [],
    name: "AlreadyRefunded",
    type: "error"
  },
  {
    inputs: [],
    name: "AuctionAlreadySettled",
    type: "error"
  },
  {
    inputs: [],
    name: "AuctionExists",
    type: "error"
  },
  {
    inputs: [],
    name: "AuctionNotActive",
    type: "error"
  },
  {
    inputs: [],
    name: "AuctionNotEnded",
    type: "error"
  },
  {
    inputs: [],
    name: "AuctionNotFound",
    type: "error"
  },
  {
    inputs: [],
    name: "BidTooLow",
    type: "error"
  },
  {
    inputs: [],
    name: "CannotRefundWinner",
    type: "error"
  },
  {
    inputs: [],
    name: "InsufficientDeposit",
    type: "error"
  },
  {
    inputs: [],
    name: "InvalidDeposit",
    type: "error"
  },
  {
    inputs: [],
    name: "InvalidDuration",
    type: "error"
  },
  {
    inputs: [],
    name: "NoBidFound",
    type: "error"
  },
  {
    inputs: [],
    name: "NotSeller",
    type: "error"
  },
  {
    inputs: [],
    name: "NotWinner",
    type: "error"
  },
  {
    inputs: [],
    name: "ReentrancyGuardReentrantCall",
    type: "error"
  },
  {
    inputs: [],
    name: "RevealNotReady",
    type: "error"
  },
  {
    inputs: [],
    name: "TransferFailed",
    type: "error"
  },
  {
    inputs: [],
    name: "ZamaProtocolUnsupported",
    type: "error"
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "timestamp",
        type: "uint256"
      }
    ],
    name: "AuctionCancelled",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        indexed: true,
        internalType: "address",
        name: "seller",
        type: "address"
      },
      {
        indexed: false,
        internalType: "string",
        name: "itemName",
        type: "string"
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "reservePrice",
        type: "uint256"
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "endTime",
        type: "uint256"
      }
    ],
    name: "AuctionCreated",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "timestamp",
        type: "uint256"
      }
    ],
    name: "AuctionEnded",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        indexed: true,
        internalType: "address",
        name: "winner",
        type: "address"
      },
      {
        indexed: false,
        internalType: "uint64",
        name: "winningBid",
        type: "uint64"
      }
    ],
    name: "AuctionSettled",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        indexed: true,
        internalType: "address",
        name: "bidder",
        type: "address"
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "timestamp",
        type: "uint256"
      }
    ],
    name: "BidPlaced",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        indexed: true,
        internalType: "address",
        name: "bidder",
        type: "address"
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "timestamp",
        type: "uint256"
      }
    ],
    name: "BidUpdated",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        indexed: true,
        internalType: "address",
        name: "bidder",
        type: "address"
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "amount",
        type: "uint256"
      }
    ],
    name: "DepositRefunded",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "timestamp",
        type: "uint256"
      }
    ],
    name: "RevealRequested",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        indexed: true,
        internalType: "address",
        name: "seller",
        type: "address"
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "amount",
        type: "uint256"
      }
    ],
    name: "WinnerPaid",
    type: "event"
  },
  {
    inputs: [],
    name: "MAX_DURATION",
    outputs: [
      {
        internalType: "uint256",
        name: "",
        type: "uint256"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "MIN_DEPOSIT",
    outputs: [
      {
        internalType: "uint256",
        name: "",
        type: "uint256"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "MIN_DURATION",
    outputs: [
      {
        internalType: "uint256",
        name: "",
        type: "uint256"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      }
    ],
    name: "cancelAuction",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      }
    ],
    name: "claimRefund",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      {
        components: [
          {
            internalType: "string",
            name: "auctionId",
            type: "string"
          },
          {
            internalType: "string",
            name: "itemName",
            type: "string"
          },
          {
            internalType: "string",
            name: "itemDescription",
            type: "string"
          },
          {
            internalType: "string",
            name: "itemImageUrl",
            type: "string"
          },
          {
            internalType: "uint256",
            name: "reservePrice",
            type: "uint256"
          },
          {
            internalType: "uint256",
            name: "depositAmount",
            type: "uint256"
          },
          {
            internalType: "uint256",
            name: "duration",
            type: "uint256"
          }
        ],
        internalType: "struct StellarAuction.AuctionInput",
        name: "input",
        type: "tuple"
      }
    ],
    name: "createAuction",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      }
    ],
    name: "endAuction",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      }
    ],
    name: "getAuction",
    outputs: [
      {
        internalType: "address",
        name: "seller",
        type: "address"
      },
      {
        internalType: "string",
        name: "itemName",
        type: "string"
      },
      {
        internalType: "string",
        name: "itemDescription",
        type: "string"
      },
      {
        internalType: "string",
        name: "itemImageUrl",
        type: "string"
      },
      {
        internalType: "uint256",
        name: "reservePrice",
        type: "uint256"
      },
      {
        internalType: "uint256",
        name: "depositAmount",
        type: "uint256"
      },
      {
        internalType: "uint256",
        name: "startTime",
        type: "uint256"
      },
      {
        internalType: "uint256",
        name: "endTime",
        type: "uint256"
      },
      {
        internalType: "enum StellarAuction.AuctionStatus",
        name: "status",
        type: "uint8"
      },
      {
        internalType: "address",
        name: "winner",
        type: "address"
      },
      {
        internalType: "uint64",
        name: "winningBid",
        type: "uint64"
      },
      {
        internalType: "uint256",
        name: "bidCount",
        type: "uint256"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "getAuctionCount",
    outputs: [
      {
        internalType: "uint256",
        name: "",
        type: "uint256"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "enum StellarAuction.AuctionStatus",
        name: "status",
        type: "uint8"
      }
    ],
    name: "getAuctionsByStatus",
    outputs: [
      {
        internalType: "string[]",
        name: "",
        type: "string[]"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        internalType: "address",
        name: "bidder",
        type: "address"
      }
    ],
    name: "getBidDeposit",
    outputs: [
      {
        internalType: "uint256",
        name: "",
        type: "uint256"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      }
    ],
    name: "getBidderCount",
    outputs: [
      {
        internalType: "uint256",
        name: "",
        type: "uint256"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        internalType: "address",
        name: "bidder",
        type: "address"
      }
    ],
    name: "hasBid",
    outputs: [
      {
        internalType: "bool",
        name: "",
        type: "bool"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        internalType: "address",
        name: "bidder",
        type: "address"
      }
    ],
    name: "isWinner",
    outputs: [
      {
        internalType: "bool",
        name: "",
        type: "bool"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "listAuctions",
    outputs: [
      {
        internalType: "string[]",
        name: "",
        type: "string[]"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      }
    ],
    name: "payWinningBid",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        internalType: "externalEuint64",
        name: "encryptedBid",
        type: "bytes32"
      },
      {
        internalType: "bytes",
        name: "proof",
        type: "bytes"
      }
    ],
    name: "placeBid",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      }
    ],
    name: "requestReveal",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        internalType: "uint64",
        name: "winningBidValue",
        type: "uint64"
      },
      {
        internalType: "address",
        name: "winnerAddress",
        type: "address"
      }
    ],
    name: "settleAuction",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "auctionId",
        type: "string"
      },
      {
        internalType: "externalEuint64",
        name: "newEncryptedBid",
        type: "bytes32"
      },
      {
        internalType: "bytes",
        name: "proof",
        type: "bytes"
      }
    ],
    name: "updateBid",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  }
] as const;

// Contract constants
export const MIN_DURATION = 3600; // 1 hour in seconds
export const MAX_DURATION = 2592000; // 30 days in seconds
export const MIN_DEPOSIT = BigInt("1000000000000000"); // 0.001 ETH in wei
