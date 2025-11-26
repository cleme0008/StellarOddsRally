import { useEffect, useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { toast } from "sonner";
import { STELLAR_AUCTION_ABI, STELLAR_AUCTION_ADDRESS } from "@/config/contracts";

/**
 * Hook for auction settlement actions (cancel, end, claim refund, pay)
 */
export function useAuctionActions() {
  const { address } = useAccount();
  const [currentAction, setCurrentAction] = useState<string>("");
  const [hasShownSubmitted, setHasShownSubmitted] = useState(false);
  const [hasShownSuccess, setHasShownSuccess] = useState(false);
  const [hasShownError, setHasShownError] = useState(false);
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
      const actionLabels: Record<string, string> = {
        cancel: "Cancel auction",
        end: "End auction",
        refund: "Claim refund",
        pay: "Payment",
        reveal: "Request reveal",
      };
      toast.loading(`${actionLabels[currentAction] || "Transaction"} submitted, waiting for confirmation...`, {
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
  }, [hash, hasShownSubmitted, currentHash, currentAction]);

  // Show success toast - transaction confirmed
  useEffect(() => {
    if (isSuccess && hash && !hasShownSuccess && hash === currentHash) {
      // Dismiss the loading toast
      toast.dismiss(`tx-${hash}`);
      const messages: Record<string, string> = {
        cancel: "Auction cancelled successfully",
        end: "Auction ended successfully",
        refund: "Deposit refunded successfully",
        pay: "Payment completed successfully",
        reveal: "Reveal requested successfully",
      };
      toast.success(messages[currentAction] || "Transaction confirmed", {
        position: "bottom-right",
        description: "Transaction has been confirmed on-chain",
        action: {
          label: "View",
          onClick: () => window.open(`https://sepolia.etherscan.io/tx/${hash}`, '_blank'),
        },
      });
      setHasShownSuccess(true);
    }
  }, [isSuccess, hash, hasShownSuccess, currentHash, currentAction]);

  // Show error toast for on-chain failure
  useEffect(() => {
    if (isError && hash && !hasShownError && hash === currentHash) {
      // Dismiss the loading toast
      toast.dismiss(`tx-${hash}`);
      const actionLabels: Record<string, string> = {
        cancel: "Cancel auction",
        end: "End auction",
        refund: "Claim refund",
        pay: "Payment",
        reveal: "Request reveal",
      };
      toast.error(`${actionLabels[currentAction] || "Transaction"} failed`, {
        position: "bottom-right",
        description: "The transaction was reverted on-chain",
        action: {
          label: "View on Etherscan",
          onClick: () => window.open(`https://sepolia.etherscan.io/tx/${hash}`, '_blank'),
        },
      });
      setHasShownError(true);
    }
  }, [isError, hash, hasShownError, currentHash, currentAction]);

  // Show write error toast (wallet rejection)
  useEffect(() => {
    if (writeError) {
      toast.error(
        writeError.message.includes("User rejected")
          ? "Transaction cancelled by user"
          : `Failed to submit transaction`,
        { position: "bottom-right" }
      );
    }
  }, [writeError]);

  const cancelAuction = async (auctionId: string): Promise<boolean> => {
    if (!address) {
      toast.error("Please connect your wallet first");
      return false;
    }

    try {
      setCurrentAction("cancel");
      writeContract({
        address: STELLAR_AUCTION_ADDRESS,
        abi: STELLAR_AUCTION_ABI,
        functionName: "cancelAuction",
        args: [auctionId],
      });
      return true;
    } catch (error) {
      console.error("Error cancelling auction:", error);
      return false;
    }
  };

  const endAuction = async (auctionId: string): Promise<boolean> => {
    if (!address) {
      toast.error("Please connect your wallet first");
      return false;
    }

    try {
      setCurrentAction("end");
      writeContract({
        address: STELLAR_AUCTION_ADDRESS,
        abi: STELLAR_AUCTION_ABI,
        functionName: "endAuction",
        args: [auctionId],
      });
      return true;
    } catch (error) {
      console.error("Error ending auction:", error);
      return false;
    }
  };

  const requestReveal = async (auctionId: string): Promise<boolean> => {
    if (!address) {
      toast.error("Please connect your wallet first");
      return false;
    }

    try {
      setCurrentAction("reveal");
      writeContract({
        address: STELLAR_AUCTION_ADDRESS,
        abi: STELLAR_AUCTION_ABI,
        functionName: "requestReveal",
        args: [auctionId],
      });
      return true;
    } catch (error) {
      console.error("Error requesting reveal:", error);
      return false;
    }
  };

  const claimRefund = async (auctionId: string): Promise<boolean> => {
    if (!address) {
      toast.error("Please connect your wallet first");
      return false;
    }

    try {
      setCurrentAction("refund");
      writeContract({
        address: STELLAR_AUCTION_ADDRESS,
        abi: STELLAR_AUCTION_ABI,
        functionName: "claimRefund",
        args: [auctionId],
      });
      return true;
    } catch (error) {
      console.error("Error claiming refund:", error);
      return false;
    }
  };

  const payWinningBid = async (auctionId: string, amountWei: bigint): Promise<boolean> => {
    if (!address) {
      toast.error("Please connect your wallet first");
      return false;
    }

    try {
      setCurrentAction("pay");
      writeContract({
        address: STELLAR_AUCTION_ADDRESS,
        abi: STELLAR_AUCTION_ABI,
        functionName: "payWinningBid",
        args: [auctionId],
        value: amountWei,
      });
      return true;
    } catch (error) {
      console.error("Error paying winning bid:", error);
      return false;
    }
  };

  return {
    cancelAuction,
    endAuction,
    requestReveal,
    claimRefund,
    payWinningBid,
    isSubmitting: isWriting || isConfirming,
    isSuccess,
    hash,
  };
}
