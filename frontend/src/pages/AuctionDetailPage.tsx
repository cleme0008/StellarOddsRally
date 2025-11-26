import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAccount } from "wagmi";
import { motion } from "framer-motion";
import {
  Clock,
  Lock,
  Copy,
  ExternalLink,
  Shield,
  AlertTriangle,
  User,
  Trophy,
  XCircle,
  RefreshCw,
  ArrowLeft,
  Coins,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ShimmerButton } from "@/components/effects/ShimmerButton";
import { toast } from "sonner";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAuction, useHasBid, useBidDeposit, useBidderCount } from "@/hooks/useAuctions";
import { usePlaceBid } from "@/hooks/usePlaceBid";
import { useAuctionActions } from "@/hooks/useAuctionActions";
import { AuctionStatus } from "@/config/contracts";
import {
  formatEth,
  parseEthToWei,
  shortenAddress,
  formatTimeRemaining,
  getTimeRemaining,
} from "@/lib/utils";

function CountdownTimer({ endTime }: { endTime: bigint }) {
  const [timeRemaining, setTimeRemaining] = useState(getTimeRemaining(Number(endTime)));

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeRemaining(getTimeRemaining(Number(endTime)));
    }, 1000);
    return () => clearInterval(timer);
  }, [endTime]);

  if (timeRemaining.total <= 0) {
    return (
      <div className="text-center">
        <div className="text-sm text-muted-foreground mb-2">Auction Status</div>
        <div className="text-2xl font-bold text-destructive">Ended</div>
      </div>
    );
  }

  return (
    <div className="text-center">
      <div className="text-sm text-muted-foreground mb-2">Time Remaining</div>
      <div className="flex justify-center gap-4 font-mono text-3xl font-bold">
        <div className="flex flex-col items-center">
          <span className="text-gradient">
            {timeRemaining.hours.toString().padStart(2, "0")}
          </span>
          <span className="text-xs text-muted-foreground">hrs</span>
        </div>
        <span className="text-primary">:</span>
        <div className="flex flex-col items-center">
          <span className="text-gradient">
            {timeRemaining.minutes.toString().padStart(2, "0")}
          </span>
          <span className="text-xs text-muted-foreground">min</span>
        </div>
        <span className="text-primary">:</span>
        <div className="flex flex-col items-center">
          <span className="text-gradient">
            {timeRemaining.seconds.toString().padStart(2, "0")}
          </span>
          <span className="text-xs text-muted-foreground">sec</span>
        </div>
      </div>
    </div>
  );
}

export default function AuctionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { address, isConnected } = useAccount();
  const [bidAmount, setBidAmount] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: auction, isLoading, refetch } = useAuction(id || "");
  const { data: hasBid } = useHasBid(id || "", address);
  const { data: bidDeposit } = useBidDeposit(id || "", address);
  const { data: bidCount } = useBidderCount(id || "");

  const { placeBid, isSubmitting: isBidSubmitting } = usePlaceBid();
  const {
    cancelAuction,
    endAuction,
    requestReveal,
    claimRefund,
    payWinningBid,
    isSubmitting: isActionSubmitting,
  } = useAuctionActions();

  const isSubmitting = isBidSubmitting || isActionSubmitting;

  if (isLoading) {
    return (
      <div className="min-h-screen pt-24 pb-12">
        <div className="container mx-auto px-4">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded w-32 mb-8" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              <div className="aspect-square bg-muted rounded-2xl" />
              <div className="space-y-6">
                <div className="h-10 bg-muted rounded w-3/4" />
                <div className="h-32 bg-muted rounded" />
                <div className="h-32 bg-muted rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!auction) {
    return (
      <div className="min-h-screen pt-24 pb-12">
        <div className="container mx-auto px-4 text-center">
          <XCircle className="h-16 w-16 mx-auto mb-4 text-destructive" />
          <h1 className="font-display text-3xl font-bold mb-4">Auction Not Found</h1>
          <p className="text-muted-foreground mb-6">
            The auction you're looking for doesn't exist or has been removed.
          </p>
          <Button asChild>
            <Link to="/auctions">Back to Auctions</Link>
          </Button>
        </div>
      </div>
    );
  }

  const timeRemaining = getTimeRemaining(Number(auction.endTime));
  const isActive = auction.status === AuctionStatus.Active && timeRemaining.total > 0;
  const isEnded = auction.status === AuctionStatus.Ended || timeRemaining.total <= 0;
  const isCancelled = auction.status === AuctionStatus.Cancelled;
  const isSettled = auction.status === AuctionStatus.Settled;
  const isSeller = address?.toLowerCase() === auction.seller.toLowerCase();
  const isWinner = address?.toLowerCase() === auction.winner?.toLowerCase();
  // hasBid can be undefined during loading, treat as false
  const userHasBid = hasBid === true;
  const canBid = isActive && !userHasBid && isConnected && !isSeller;
  const canCancel = isActive && isSeller && (bidCount || 0) === 0;
  const canEnd = isActive && isSeller && timeRemaining.total <= 0;
  const canReveal = isEnded && !isSettled && !isCancelled;
  const canClaimRefund = (isEnded || isCancelled) && userHasBid && !isWinner;
  const canPay = isEnded && isWinner && !isSettled;

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(auction.seller);
    toast.success("Address copied to clipboard");
  };

  const handlePlaceBid = async () => {
    if (!id || !address) return;

    const bidAmountWei = parseEthToWei(bidAmount);
    if (bidAmountWei < auction.reservePrice) {
      toast.error("Bid must meet reserve price");
      return;
    }

    const success = await placeBid({
      auctionId: id,
      bidAmountWei,
      depositAmountWei: auction.requiredDeposit,
    });

    if (success) {
      setIsDialogOpen(false);
      setBidAmount("");
      refetch();
    }
  };

  const handleCancel = async () => {
    if (!id) return;
    await cancelAuction(id);
    refetch();
  };

  const handleEnd = async () => {
    if (!id) return;
    await endAuction(id);
    refetch();
  };

  const handleReveal = async () => {
    if (!id) return;
    await requestReveal(id);
    refetch();
  };

  const handleClaimRefund = async () => {
    if (!id) return;
    await claimRefund(id);
    refetch();
  };

  const handlePay = async () => {
    if (!id || !auction.winningBid) return;
    const depositWei = auction.requiredDeposit;
    const amountToPay = auction.winningBid - depositWei;
    await payWinningBid(id, amountToPay > 0n ? amountToPay : 0n);
    refetch();
  };

  const statusBadge = () => {
    if (isCancelled) {
      return (
        <Badge variant="destructive" className="mb-4">
          <XCircle className="h-3 w-3 mr-1" />
          Cancelled
        </Badge>
      );
    }
    if (isSettled) {
      return (
        <Badge className="bg-success/10 text-success border-success/20 mb-4">
          <Trophy className="h-3 w-3 mr-1" />
          Settled
        </Badge>
      );
    }
    if (isEnded) {
      return (
        <Badge variant="secondary" className="mb-4">
          <Clock className="h-3 w-3 mr-1" />
          Ended
        </Badge>
      );
    }
    return (
      <Badge className="bg-success/10 text-success border-success/20 mb-4">
        <span className="animate-glow-pulse mr-1">●</span>
        Live Auction
      </Badge>
    );
  };

  return (
    <div className="min-h-screen pt-24 pb-12">
      <div className="container mx-auto px-4">
        <Button
          variant="ghost"
          className="mb-6"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Image Section */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="relative rounded-2xl overflow-hidden group">
              {auction.itemImageUrl ? (
                <img
                  src={auction.itemImageUrl}
                  alt={auction.itemName}
                  className="w-full aspect-square object-cover"
                />
              ) : (
                <div className="w-full aspect-square bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                  <Lock className="h-24 w-24 text-primary/40" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-background/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </motion.div>

          {/* Details Section */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div>
              {statusBadge()}
              <h1 className="font-display text-4xl font-bold mb-4">
                {auction.itemName}
              </h1>
              <div className="flex items-center gap-3 text-muted-foreground">
                <User className="h-4 w-4" />
                <span className="font-mono">{shortenAddress(auction.seller)}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyAddress}
                  className="h-6 w-6 p-0"
                >
                  <Copy className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0" asChild>
                  <a
                    href={`https://sepolia.etherscan.io/address/${auction.seller}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </Button>
                {isSeller && (
                  <Badge variant="outline" className="ml-2">
                    Your Auction
                  </Badge>
                )}
              </div>
            </div>

            {/* Countdown */}
            <Card className="glass-panel p-6">
              <CountdownTimer endTime={auction.endTime} />
            </Card>

            {/* Pricing Info */}
            <Card className="glass-panel p-6 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Reserve Price</span>
                <span className="font-mono text-xl font-bold text-primary">
                  {formatEth(auction.reservePrice)} ETH
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Required Deposit</span>
                <span className="font-mono font-bold">
                  {formatEth(auction.requiredDeposit)} ETH
                </span>
              </div>
              {isSettled && auction.winningBid && auction.winningBid > 0n && (
                <div className="flex justify-between items-center pt-2 border-t border-border">
                  <span className="text-muted-foreground">Winning Bid</span>
                  <span className="font-mono text-xl font-bold text-success">
                    {formatEth(auction.winningBid)} ETH
                  </span>
                </div>
              )}
            </Card>

            {/* Winner info */}
            {isSettled && auction.winner && auction.winner !== "0x0000000000000000000000000000000000000000" && (
              <Card className="glass-panel p-6">
                <div className="flex items-center gap-3">
                  <Trophy className="h-6 w-6 text-primary" />
                  <div>
                    <div className="text-sm text-muted-foreground">Winner</div>
                    <div className="font-mono font-bold">
                      {isWinner ? "You!" : shortenAddress(auction.winner)}
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* User bid status */}
            {hasBid && (
              <Card className="glass-panel p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Lock className="h-5 w-5 text-primary" />
                    <div>
                      <div className="text-sm text-muted-foreground">Your Bid</div>
                      <div className="font-bold">Sealed (Encrypted)</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">Deposit Locked</div>
                    <div className="font-mono font-bold">
                      {bidDeposit ? formatEth(bidDeposit) : formatEth(auction.requiredDeposit)} ETH
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="space-y-3">
              {/* Place Bid */}
              {canBid && (
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <ShimmerButton className="w-full py-6 text-lg">
                      <Lock className="mr-2 h-5 w-5" />
                      Place Sealed Bid
                    </ShimmerButton>
                  </DialogTrigger>
                  <DialogContent className="border-primary/20 bg-card">
                    <DialogHeader>
                      <DialogTitle className="font-display text-2xl">
                        Place Your Sealed Bid
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-6">
                      <div>
                        <Label className="text-base mb-2 block">
                          Bid Amount (ETH)
                        </Label>
                        <div className="relative">
                          <Input
                            type="number"
                            step="0.001"
                            placeholder="0.00"
                            value={bidAmount}
                            onChange={(e) => setBidAmount(e.target.value)}
                            className="text-2xl font-mono pr-16 h-14"
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-mono">
                            ETH
                          </span>
                        </div>
                      </div>

                      {bidAmount &&
                        parseEthToWei(bidAmount) < auction.reservePrice && (
                          <Alert variant="destructive">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertDescription>
                              Bid must be at least {formatEth(auction.reservePrice)}{" "}
                              ETH
                            </AlertDescription>
                          </Alert>
                        )}

                      <div className="flex items-center gap-2 text-sm text-muted-foreground bg-primary/5 p-4 rounded-lg">
                        <Shield className="h-4 w-4 text-primary" />
                        Your bid will be encrypted with FHE and remain hidden
                        until auction ends
                      </div>

                      <Card className="glass-panel p-4 space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            Required Deposit
                          </span>
                          <span className="font-mono">
                            {formatEth(auction.requiredDeposit)} ETH
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Your Bid</span>
                          <span className="font-mono text-primary flex items-center gap-1">
                            <Lock className="h-3 w-3" />
                            Hidden
                          </span>
                        </div>
                      </Card>

                      <ShimmerButton
                        className="w-full py-4"
                        onClick={handlePlaceBid}
                        disabled={
                          isSubmitting ||
                          !bidAmount ||
                          parseEthToWei(bidAmount) < auction.reservePrice
                        }
                      >
                        {isSubmitting ? (
                          <>
                            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <Lock className="mr-2 h-4 w-4" />
                            Place Sealed Bid
                          </>
                        )}
                      </ShimmerButton>
                    </div>
                  </DialogContent>
                </Dialog>
              )}

              {/* Connect Wallet */}
              {!isConnected && isActive && (
                <Card className="glass-panel p-6 text-center">
                  <p className="text-muted-foreground mb-4">
                    Connect your wallet to place a bid
                  </p>
                  <ConnectButton />
                </Card>
              )}

              {/* Already bid message */}
              {hasBid && isActive && (
                <Card className="glass-panel p-4 text-center">
                  <p className="text-muted-foreground">
                    You have already placed a bid on this auction
                  </p>
                </Card>
              )}

              {/* Seller Actions */}
              {isSeller && (
                <div className="flex gap-3">
                  {canCancel && (
                    <Button
                      variant="destructive"
                      className="flex-1"
                      onClick={handleCancel}
                      disabled={isSubmitting}
                    >
                      <XCircle className="mr-2 h-4 w-4" />
                      Cancel Auction
                    </Button>
                  )}
                  {canEnd && (
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={handleEnd}
                      disabled={isSubmitting}
                    >
                      End Auction
                    </Button>
                  )}
                </div>
              )}

              {/* Reveal Action */}
              {canReveal && (
                <Button
                  className="w-full luxury-button"
                  onClick={handleReveal}
                  disabled={isSubmitting}
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${isSubmitting ? "animate-spin" : ""}`} />
                  Request Winner Reveal
                </Button>
              )}

              {/* Claim Refund */}
              {canClaimRefund && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleClaimRefund}
                  disabled={isSubmitting}
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${isSubmitting ? "animate-spin" : ""}`} />
                  Claim Deposit Refund
                </Button>
              )}

              {/* Pay Winning Bid */}
              {canPay && (
                <Button
                  className="w-full luxury-button"
                  onClick={handlePay}
                  disabled={isSubmitting}
                >
                  <Coins className="mr-2 h-4 w-4" />
                  Pay & Complete Purchase
                </Button>
              )}
            </div>

            {/* Bid Activity */}
            <Card className="glass-panel p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-display text-xl font-bold">Bid Activity</h3>
                <span className="text-sm text-muted-foreground">
                  {Number(bidCount || 0)} sealed bids
                </span>
              </div>
              <div className="space-y-3">
                {Number(bidCount || 0) > 0 ? (
                  Array.from({ length: Math.min(Number(bidCount || 0), 5) }).map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="flex items-center justify-between p-3 rounded-lg bg-background/50"
                    >
                      <div className="flex items-center gap-3">
                        <Lock className="h-4 w-4 text-primary" />
                        <span className="font-mono text-sm text-muted-foreground">
                          Bidder #{i + 1}
                        </span>
                      </div>
                      <Badge variant="secondary">
                        <Lock className="h-3 w-3 mr-1" />
                        Encrypted
                      </Badge>
                    </motion.div>
                  ))
                ) : (
                  <p className="text-center text-muted-foreground py-4">
                    No bids yet. Be the first to bid!
                  </p>
                )}
              </div>
            </Card>
          </motion.div>
        </div>

        {/* Description */}
        {auction.itemDescription && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-12"
          >
            <Card className="glass-panel p-8">
              <h2 className="font-display text-2xl font-bold mb-4">Description</h2>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {auction.itemDescription}
              </p>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}
