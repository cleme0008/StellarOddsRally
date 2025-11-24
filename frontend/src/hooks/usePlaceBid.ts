import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { toast } from "sonner";
import { STELLAR_AUCTION_ABI, STELLAR_AUCTION_ADDRESS } from "@/config/contracts";
import { encryptBidAmount, initializeFHE } from "@/lib/fhe";
import type { Address } from "viem";

interface PlaceBidParams {
  auctionId: string;
  bidAmountWei: bigint;
  depositAmountWei: bigint;
}

export function usePlaceBid() {
  const { address } = useAccount();
  const [isEncrypting, setIsEncrypting] = useState(false);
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
    error: waitError,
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
      toast.loading("Transaction submitted, waiting for confirmation...", {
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
      toast.success("Sealed bid placed successfully!", {
        position: "bottom-right",
        description: "Your encrypted bid has been confirmed on-chain",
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
      toast.error("Bid transaction failed", {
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
          : "Failed to place bid",
        { position: "bottom-right" }
      );
    }
  }, [writeError]);

  const placeBid = async ({ auctionId, bidAmountWei, depositAmountWei }: PlaceBidParams): Promise<boolean> => {
    if (!address) {
      toast.error("Please connect your wallet first");
      return false;
    }

    if (bidAmountWei <= BigInt(0)) {
      toast.error("Please enter a valid bid amount");
      return false;
    }

    try {
      setIsEncrypting(true);
      toast.info("Encrypting your bid with FHE...", {
        position: "bottom-right",
        description: "This may take a few seconds",
      });

      // Initialize FHE if needed
      await initializeFHE();

      // Encrypt the bid amount
      const encrypted = await encryptBidAmount(bidAmountWei, address as Address);

      setIsEncrypting(false);

      // Submit to the smart contract (toast will be shown by useEffect when hash is available)
      writeContract({
        address: STELLAR_AUCTION_ADDRESS,
        abi: STELLAR_AUCTION_ABI,
        functionName: "placeBid",
        args: [auctionId, encrypted.bidHandle, encrypted.proof],
        value: depositAmountWei,
      });

      return true;
    } catch (error) {
      setIsEncrypting(false);
      console.error("Error placing bid:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to encrypt bid",
        { position: "bottom-right" }
      );
      return false;
    }
  };

  return {
    placeBid,
    isEncrypting,
    isSubmitting: isWriting || isConfirming,
    isSuccess,
    hash,
  };
}
