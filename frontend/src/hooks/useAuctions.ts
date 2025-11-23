import { useReadContract, useReadContracts } from "wagmi";
import { STELLAR_AUCTION_ABI, STELLAR_AUCTION_ADDRESS, AuctionStatus } from "@/config/contracts";

export interface Auction {
  id: string;
  seller: `0x${string}`;
  itemName: string;
  itemDescription: string;
  itemImageUrl: string;
  reservePrice: bigint;
  requiredDeposit: bigint;
  startTime: bigint;
  endTime: bigint;
  status: AuctionStatus;
  winner: `0x${string}`;
  winningBid: bigint;
  bidCount: bigint;
}

/**
 * Hook to list all auction IDs
 */
export function useAuctionList() {
  const result = useReadContract({
    address: STELLAR_AUCTION_ADDRESS,
    abi: STELLAR_AUCTION_ABI,
    functionName: "listAuctions",
  });

  return {
    ...result,
    data: (result.data as string[] | undefined) || [],
  };
}

/**
 * Hook to get auction count
 */
export function useAuctionCount() {
  return useReadContract({
    address: STELLAR_AUCTION_ADDRESS,
    abi: STELLAR_AUCTION_ABI,
    functionName: "getAuctionCount",
  });
}

/**
 * Hook to get a single auction by ID
 */
export function useAuction(auctionId: string | undefined) {
  const { data, isLoading, error, refetch } = useReadContract({
    address: STELLAR_AUCTION_ADDRESS,
    abi: STELLAR_AUCTION_ABI,
    functionName: "getAuction",
    args: auctionId ? [auctionId] : undefined,
    query: {
      enabled: !!auctionId,
    },
  });

  const auction: Auction | undefined = data ? {
    id: auctionId!,
    seller: data[0],
    itemName: data[1],
    itemDescription: data[2],
    itemImageUrl: data[3],
    reservePrice: data[4],
    requiredDeposit: data[5],
    startTime: data[6],
    endTime: data[7],
    status: data[8] as AuctionStatus,
    winner: data[9],
    winningBid: BigInt(data[10]),
    bidCount: data[11],
  } : undefined;

  return { data: auction, isLoading, error, refetch };
}

/**
 * Hook to get multiple auctions by IDs
 */
export function useAuctions(auctionIds: string[] | undefined) {
  const contracts = auctionIds?.map((id) => ({
    address: STELLAR_AUCTION_ADDRESS,
    abi: STELLAR_AUCTION_ABI,
    functionName: "getAuction" as const,
    args: [id] as const,
  })) || [];

  const { data, isLoading, error, refetch } = useReadContracts({
    contracts,
    query: {
      enabled: !!auctionIds && auctionIds.length > 0,
    },
  });

  const auctions: Auction[] = data?.map((result, index) => {
    if (result.status === "success" && result.result) {
      const r = result.result as readonly [
        `0x${string}`, string, string, string, bigint, bigint, bigint, bigint, number, `0x${string}`, bigint, bigint
      ];
      return {
        id: auctionIds![index],
        seller: r[0],
        itemName: r[1],
        itemDescription: r[2],
        itemImageUrl: r[3],
        reservePrice: r[4],
        requiredDeposit: r[5],
        startTime: r[6],
        endTime: r[7],
        status: r[8] as AuctionStatus,
        winner: r[9],
        winningBid: BigInt(r[10]),
        bidCount: r[11],
      };
    }
    return null;
  }).filter((a): a is Auction => a !== null) || [];

  return { data: auctions, isLoading, error, refetch };
}

/**
 * Hook to get auctions by status
 */
export function useAuctionsByStatus(status: AuctionStatus) {
  return useReadContract({
    address: STELLAR_AUCTION_ADDRESS,
    abi: STELLAR_AUCTION_ABI,
    functionName: "getAuctionsByStatus",
    args: [status],
  });
}

/**
 * Hook to get bidder count for an auction
 */
export function useBidderCount(auctionId: string | undefined) {
  return useReadContract({
    address: STELLAR_AUCTION_ADDRESS,
    abi: STELLAR_AUCTION_ABI,
    functionName: "getBidderCount",
    args: auctionId ? [auctionId] : undefined,
    query: {
      enabled: !!auctionId,
    },
  });
}

/**
 * Hook to check if user has bid on auction
 */
export function useHasBid(auctionId: string | undefined, bidder: `0x${string}` | undefined) {
  return useReadContract({
    address: STELLAR_AUCTION_ADDRESS,
    abi: STELLAR_AUCTION_ABI,
    functionName: "hasBid",
    args: auctionId && bidder ? [auctionId, bidder] : undefined,
    query: {
      enabled: !!auctionId && !!bidder,
    },
  });
}

/**
 * Hook to check if user is winner
 */
export function useIsWinner(auctionId: string | undefined, bidder: `0x${string}` | undefined) {
  return useReadContract({
    address: STELLAR_AUCTION_ADDRESS,
    abi: STELLAR_AUCTION_ABI,
    functionName: "isWinner",
    args: auctionId && bidder ? [auctionId, bidder] : undefined,
    query: {
      enabled: !!auctionId && !!bidder,
    },
  });
}

/**
 * Hook to get user's bid deposit
 */
export function useBidDeposit(auctionId: string | undefined, bidder: `0x${string}` | undefined) {
  return useReadContract({
    address: STELLAR_AUCTION_ADDRESS,
    abi: STELLAR_AUCTION_ABI,
    functionName: "getBidDeposit",
    args: auctionId && bidder ? [auctionId, bidder] : undefined,
    query: {
      enabled: !!auctionId && !!bidder,
    },
  });
}
