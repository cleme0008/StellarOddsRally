import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { toast } from "sonner";
import { STELLAR_AUCTION_ABI, STELLAR_AUCTION_ADDRESS } from "@/config/contracts";
import { parseEthToWei } from "@/lib/utils";

export interface AuctionInput {
  auctionId: string;
  itemName: string;
  itemDescription: string;
  itemImageUrl: string;
  reservePriceEth: string;
  depositAmountEth: string;
  durationHours: number;
}

export function useCreateAuction() {
  const { address } = useAccount();
  const [hasShownSuccess, setHasShownSuccess] = useState(false);
  const [hasShownError, setHasShownError] = useState(false);
  const [hasShownSubmitted, setHasShownSubmitted] = useState(false);
  const [currentHash, setCurrentHash] = useState<`0x${string}` | undefined>(undefined);

  const {
    writeContract,
    data: hash,
    isPending: isWriting,
    error: writeError,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
    isError,
  } = useWaitForTransactionReceipt({
    hash,
  });

  // Track hash changes and reset flags
  useEffect(() => {
    if (hash && hash !== currentHash) {
      setCurrentHash(hash);
      setHasShownSubmitted(false);
      setHasShownSuccess(false);
      setHasShownError(false);
    }
  }, [hash, currentHash]);

  // Show submission toast - waiting for confirmation
  useEffect(() => {
    if (hash && !hasShownSubmitted && hash === currentHash) {
      toast.loading("Creating auction, waiting for confirmation...", {
        id: `tx-${hash}`,
        position: "bottom-right",
        description: "Click to view on Etherscan",
        action: {
          label: "View",
          onClick: () => window.open(`https://sepolia.etherscan.io/tx/${hash}`, '_blank'),
        },
      });
      setHasShownSubmitted(true);
    }
  }, [hash, hasShownSubmitted, currentHash]);

  // Show success toast - transaction confirmed
  useEffect(() => {
    if (isSuccess && hash && !hasShownSuccess && hash === currentHash) {
      // Dismiss the loading toast
      toast.dismiss(`tx-${hash}`);
      toast.success("Auction created successfully!", {
        position: "bottom-right",
        description: "Your auction is now live on-chain",
        action: {
          label: "View on Etherscan",
          onClick: () => window.open(`https://sepolia.etherscan.io/tx/${hash}`, '_blank'),
        },
      });
      setHasShownSuccess(true);
    }
  }, [isSuccess, hash, hasShownSuccess, currentHash]);

  // Show error toast for on-chain failure
  useEffect(() => {
    if (isError && hash && !hasShownError && hash === currentHash) {
      // Dismiss the loading toast
      toast.dismiss(`tx-${hash}`);
      toast.error("Auction creation failed", {
        position: "bottom-right",
        description: "The transaction was reverted on-chain",
        action: {
          label: "View on Etherscan",
          onClick: () => window.open(`https://sepolia.etherscan.io/tx/${hash}`, '_blank'),
        },
      });
      setHasShownError(true);
    }
  }, [isError, hash, hasShownError, currentHash]);

  // Show write error toast
  useEffect(() => {
    if (writeError) {
      toast.error(
        writeError.message.includes("User rejected")
          ? "Transaction cancelled"
          : "Failed to create auction",
        { position: "bottom-right" }
      );
    }
  }, [writeError]);

  const createAuction = async (input: AuctionInput): Promise<boolean> => {
    if (!address) {
      toast.error("Please connect your wallet first");
      return false;
    }

    if (!input.auctionId || !input.itemName) {
      toast.error("Please fill in all required fields");
      return false;
    }

    const reservePriceWei = parseEthToWei(input.reservePriceEth);
    const depositAmountWei = parseEthToWei(input.depositAmountEth);
    const durationSeconds = BigInt(input.durationHours * 3600);

    if (reservePriceWei <= BigInt(0)) {
      toast.error("Reserve price must be greater than 0");
      return false;
    }

    if (depositAmountWei < BigInt("1000000000000000")) {
      toast.error("Deposit must be at least 0.001 ETH");
      return false;
    }

    if (durationSeconds < BigInt(3600)) {
      toast.error("Duration must be at least 1 hour");
      return false;
    }

    try {
      // Toast will be shown by useEffect when hash is available
      writeContract({
        address: STELLAR_AUCTION_ADDRESS,
        abi: STELLAR_AUCTION_ABI,
        functionName: "createAuction",
        args: [{
          auctionId: input.auctionId,
          itemName: input.itemName,
          itemDescription: input.itemDescription,
          itemImageUrl: input.itemImageUrl,
          reservePrice: reservePriceWei,
          depositAmount: depositAmountWei,
          duration: durationSeconds,
        }],
      });

      return true;
    } catch (error) {
      console.error("Error creating auction:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to create auction"
      );
      return false;
    }
  };

  return {
    createAuction,
    isSubmitting: isWriting || isConfirming,
    isSuccess,
    hash,
  };
}
