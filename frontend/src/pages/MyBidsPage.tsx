import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAccount } from "wagmi";
import { motion } from "framer-motion";
import { Clock, Lock, RefreshCw, Trophy, XCircle, Coins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAuctionList, useAuctions, useHasBid } from "@/hooks/useAuctions";
import { useAuctionActions } from "@/hooks/useAuctionActions";
import { formatEth, shortenAddress, formatTimeRemaining, getTimeRemaining } from "@/lib/utils";
import { AuctionStatus } from "@/config/contracts";
import type { Auction } from "@/hooks/useAuctions";

function BidCard({
  auction,
  userAddress
}: {
  auction: Auction;
  userAddress: string;
}) {
  const { claimRefund, payWinningBid, isSubmitting } = useAuctionActions();

  const isWinner = auction.winner?.toLowerCase() === userAddress.toLowerCase();
  const isEnded = auction.status === AuctionStatus.Ended || auction.status === AuctionStatus.Settled;
  const isCancelled = auction.status === AuctionStatus.Cancelled;
  const timeRemaining = getTimeRemaining(Number(auction.endTime));
  const isActive = auction.status === AuctionStatus.Active && timeRemaining.total > 0;
  const canClaimRefund = (isEnded || isCancelled) && !isWinner;
  const canPay = isEnded && isWinner && auction.status !== AuctionStatus.Settled;

  const handleClaimRefund = async () => {
    await claimRefund(auction.id);
  };

  const handlePay = async () => {
    if (auction.winningBid) {
      const depositWei = auction.requiredDeposit;
      const amountToPay = auction.winningBid - depositWei;
      await payWinningBid(auction.id, amountToPay > 0n ? amountToPay : 0n);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="glass-panel overflow-hidden">
        <div className="flex">
          {auction.itemImageUrl && (
            <div className="w-32 h-32 flex-shrink-0">
              <img
                src={auction.itemImageUrl}
                alt={auction.itemName}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <CardContent className="flex-1 p-4">
            <div className="flex items-start justify-between mb-2">
              <div>
                <Link
                  to={`/auction/${auction.id}`}
                  className="font-display text-lg font-bold hover:text-primary transition-colors"
                >
                  {auction.itemName}
                </Link>
                <p className="text-sm text-muted-foreground">
                  Seller: {shortenAddress(auction.seller)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isCancelled && (
                  <Badge variant="destructive">
                    <XCircle className="h-3 w-3 mr-1" />
                    Cancelled
                  </Badge>
                )}
                {isEnded && isWinner && (
                  <Badge className="bg-success/20 text-success border-success/30">
                    <Trophy className="h-3 w-3 mr-1" />
                    Winner
                  </Badge>
                )}
                {isActive && (
                  <Badge className="bg-primary/20 text-primary border-primary/30">
                    <Clock className="h-3 w-3 mr-1" />
                    {formatTimeRemaining(Number(auction.endTime))}
                  </Badge>
                )}
                {isEnded && !isWinner && !isCancelled && (
                  <Badge variant="secondary">
                    Ended
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Your Deposit:</span>{" "}
                  <span className="font-mono font-bold">
                    {formatEth(auction.requiredDeposit)} ETH
                  </span>
                </div>
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Lock className="h-3 w-3" />
                  <span>Bid encrypted</span>
                </div>
              </div>

              <div className="flex gap-2">
                {canClaimRefund && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleClaimRefund}
                    disabled={isSubmitting}
                  >
                    <RefreshCw className={`h-4 w-4 mr-1 ${isSubmitting ? 'animate-spin' : ''}`} />
                    Claim Refund
                  </Button>
                )}
                {canPay && (
                  <Button
                    size="sm"
                    className="luxury-button"
                    onClick={handlePay}
                    disabled={isSubmitting}
                  >
                    <Coins className="h-4 w-4 mr-1" />
                    Pay & Claim
                  </Button>
                )}
                <Button size="sm" variant="ghost" asChild>
                  <Link to={`/auction/${auction.id}`}>View</Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </div>
      </Card>
    </motion.div>
  );
}

// Component to check if user has bid on a specific auction
function UserBidChecker({
  auctionId,
  userAddress,
  onHasBid
}: {
  auctionId: string;
  userAddress: `0x${string}`;
  onHasBid: (auctionId: string, hasBid: boolean) => void;
}) {
  const { data: hasBid } = useHasBid(auctionId, userAddress);

  // Report bid status when it changes
  useMemo(() => {
    if (hasBid !== undefined) {
      onHasBid(auctionId, hasBid === true);
    }
  }, [auctionId, hasBid, onHasBid]);

  return null;
}

export default function MyBidsPage() {
  const { isConnected, address } = useAccount();
  const [activeTab, setActiveTab] = useState("active");
  const [userBids, setUserBids] = useState<Record<string, boolean>>({});

  // Get all auctions
  const { data: allAuctionIds = [], isLoading: isLoadingIds } = useAuctionList();
  const { data: allAuctions = [], isLoading: isLoadingAuctions } = useAuctions(allAuctionIds);

  const isLoading = isLoadingIds || isLoadingAuctions;

  // Callback to update user bids
  const handleBidCheck = useMemo(() => {
    return (auctionId: string, hasBid: boolean) => {
      setUserBids(prev => {
        if (prev[auctionId] === hasBid) return prev;
        return { ...prev, [auctionId]: hasBid };
      });
    };
  }, []);

  // Filter auctions where user has bid
  const userBidAuctions = useMemo(() => {
    return allAuctions.filter(auction => userBids[auction.id] === true);
  }, [allAuctions, userBids]);

  // Categorize bids
  const { activeBids, wonBids, lostBids } = useMemo(() => {
    const active: Auction[] = [];
    const won: Auction[] = [];
    const lost: Auction[] = [];

    userBidAuctions.forEach(auction => {
      const timeRemaining = getTimeRemaining(Number(auction.endTime));
      const isActive = auction.status === AuctionStatus.Active && timeRemaining.total > 0;
      const isEnded = auction.status === AuctionStatus.Ended || auction.status === AuctionStatus.Settled;
      const isCancelled = auction.status === AuctionStatus.Cancelled;
      const isWinner = address && auction.winner?.toLowerCase() === address.toLowerCase();

      if (isActive) {
        active.push(auction);
      } else if (isEnded && isWinner) {
        won.push(auction);
      } else if (isEnded || isCancelled) {
        lost.push(auction);
      }
    });

    return { activeBids: active, wonBids: won, lostBids: lost };
  }, [userBidAuctions, address]);

  if (!isConnected) {
    return (
      <div className="min-h-screen pt-24 pb-12">
        <div className="container mx-auto px-4">
          <Card className="max-w-lg mx-auto glass-panel">
            <CardHeader className="text-center">
              <CardTitle className="font-display text-2xl">Connect Wallet</CardTitle>
              <CardDescription>
                Connect your wallet to view your bids
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <ConnectButton />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-12">
      <div className="container mx-auto px-4">
        {/* Hidden components to check user bids */}
        {address && allAuctionIds.map(id => (
          <UserBidChecker
            key={id}
            auctionId={id}
            userAddress={address}
            onHasBid={handleBidCheck}
          />
        ))}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-4xl font-bold mb-2">
            My <span className="text-gradient">Bids</span>
          </h1>
          <p className="text-muted-foreground">
            Track your sealed bids and claim winnings
          </p>
        </motion.div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="active">
              Active {activeBids.length > 0 && `(${activeBids.length})`}
            </TabsTrigger>
            <TabsTrigger value="won">
              Won {wonBids.length > 0 && `(${wonBids.length})`}
            </TabsTrigger>
            <TabsTrigger value="lost">
              Lost {lostBids.length > 0 && `(${lostBids.length})`}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {isLoading ? (
              <div className="grid gap-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="glass-panel animate-pulse">
                    <CardContent className="p-6 h-32" />
                  </Card>
                ))}
              </div>
            ) : activeBids.length === 0 ? (
              <Card className="glass-panel">
                <CardContent className="p-12 text-center">
                  <Lock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="font-display text-xl font-bold mb-2">No Active Bids</h3>
                  <p className="text-muted-foreground mb-4">
                    You haven't placed any bids on active auctions
                  </p>
                  <Button asChild>
                    <Link to="/auctions">Browse Auctions</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {activeBids.map((auction) => (
                  <BidCard key={auction.id} auction={auction} userAddress={address!} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="won" className="space-y-4">
            {wonBids.length === 0 ? (
              <Card className="glass-panel">
                <CardContent className="p-12 text-center">
                  <Trophy className="h-12 w-12 mx-auto mb-4 text-primary" />
                  <h3 className="font-display text-xl font-bold mb-2">No Won Auctions</h3>
                  <p className="text-muted-foreground">
                    Auctions you've won will appear here
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {wonBids.map((auction) => (
                  <BidCard key={auction.id} auction={auction} userAddress={address!} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="lost" className="space-y-4">
            {lostBids.length === 0 ? (
              <Card className="glass-panel">
                <CardContent className="p-12 text-center">
                  <RefreshCw className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="font-display text-xl font-bold mb-2">No Lost Auctions</h3>
                  <p className="text-muted-foreground">
                    You can claim deposit refunds for lost auctions here
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {lostBids.map((auction) => (
                  <BidCard key={auction.id} auction={auction} userAddress={address!} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
