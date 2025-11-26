import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAccount } from "wagmi";
import { motion } from "framer-motion";
import {
  Clock,
  Lock,
  Plus,
  RefreshCw,
  Trophy,
  XCircle,
  Eye,
  Coins,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAuctionList, useAuction } from "@/hooks/useAuctions";
import { useAuctionActions } from "@/hooks/useAuctionActions";
import { formatEth, formatTimeRemaining, getTimeRemaining } from "@/lib/utils";
import { AuctionStatus } from "@/config/contracts";

function AuctionManageCard({ auctionId, userAddress }: { auctionId: string; userAddress: string }) {
  const { data: auction, isLoading, refetch } = useAuction(auctionId);
  const { cancelAuction, endAuction, requestReveal, isSubmitting } = useAuctionActions();

  if (isLoading || !auction) {
    return (
      <Card className="glass-panel animate-pulse">
        <CardContent className="p-6 h-40" />
      </Card>
    );
  }

  // Only show auctions created by this user
  if (auction.seller.toLowerCase() !== userAddress.toLowerCase()) {
    return null;
  }

  const timeRemaining = getTimeRemaining(Number(auction.endTime));
  const isActive = auction.status === AuctionStatus.Active && timeRemaining.total > 0;
  const isEnded = auction.status === AuctionStatus.Ended || timeRemaining.total <= 0;
  const isCancelled = auction.status === AuctionStatus.Cancelled;
  const isSettled = auction.status === AuctionStatus.Settled;
  const canCancel = isActive && auction.bidCount === 0;
  const canEnd = isActive && timeRemaining.total <= 0;
  const canReveal = isEnded && !isSettled && !isCancelled;

  const handleCancel = async () => {
    await cancelAuction(auctionId);
    refetch();
  };

  const handleEnd = async () => {
    await endAuction(auctionId);
    refetch();
  };

  const handleReveal = async () => {
    await requestReveal(auctionId);
    refetch();
  };

  const statusBadge = () => {
    if (isCancelled) {
      return (
        <Badge variant="destructive">
          <XCircle className="h-3 w-3 mr-1" />
          Cancelled
        </Badge>
      );
    }
    if (isSettled) {
      return (
        <Badge className="bg-success/20 text-success border-success/30">
          <Trophy className="h-3 w-3 mr-1" />
          Settled
        </Badge>
      );
    }
    if (isEnded) {
      return (
        <Badge variant="secondary">
          <Clock className="h-3 w-3 mr-1" />
          Ended
        </Badge>
      );
    }
    return (
      <Badge className="bg-primary/20 text-primary border-primary/30">
        <span className="animate-glow-pulse mr-1">●</span>
        Active
      </Badge>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="glass-panel overflow-hidden">
        <div className="flex">
          {auction.itemImageUrl && (
            <div className="w-40 h-40 flex-shrink-0">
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
                  to={`/auction/${auctionId}`}
                  className="font-display text-lg font-bold hover:text-primary transition-colors"
                >
                  {auction.itemName}
                </Link>
                <p className="text-sm text-muted-foreground line-clamp-1">
                  {auction.itemDescription || "No description"}
                </p>
              </div>
              {statusBadge()}
            </div>

            <div className="grid grid-cols-3 gap-4 mt-4 text-sm">
              <div>
                <span className="text-muted-foreground">Reserve Price:</span>
                <div className="font-mono font-bold text-primary">
                  {formatEth(auction.reservePrice)} ETH
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Bids:</span>
                <div className="font-bold flex items-center gap-1">
                  <Lock className="h-3 w-3" />
                  {auction.bidCount} sealed
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">
                  {isActive ? "Time Left:" : "Status:"}
                </span>
                <div className="font-bold">
                  {isActive ? (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-primary" />
                      {formatTimeRemaining(Number(auction.endTime))}
                    </span>
                  ) : isSettled ? (
                    <span className="text-success">Completed</span>
                  ) : isCancelled ? (
                    <span className="text-destructive">Cancelled</span>
                  ) : (
                    <span className="text-muted-foreground">Awaiting Reveal</span>
                  )}
                </div>
              </div>
            </div>

            {/* Winner info if settled */}
            {isSettled && auction.winner && auction.winner !== "0x0000000000000000000000000000000000000000" && (
              <div className="mt-3 p-2 rounded bg-success/10 text-sm">
                <Trophy className="h-3 w-3 inline mr-1 text-success" />
                Won by {auction.winner.slice(0, 6)}...{auction.winner.slice(-4)}
                {auction.winningBid && auction.winningBid > 0n && (
                  <span className="ml-2 font-mono text-success">
                    for {formatEth(auction.winningBid)} ETH
                  </span>
                )}
              </div>
            )}

            <div className="flex gap-2 mt-4">
              <Button size="sm" variant="ghost" asChild>
                <Link to={`/auction/${auctionId}`}>
                  <Eye className="h-4 w-4 mr-1" />
                  View
                </Link>
              </Button>

              {canCancel && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleCancel}
                  disabled={isSubmitting}
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
              )}

              {canEnd && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleEnd}
                  disabled={isSubmitting}
                >
                  End Auction
                </Button>
              )}

              {canReveal && (
                <Button
                  size="sm"
                  className="luxury-button"
                  onClick={handleReveal}
                  disabled={isSubmitting}
                >
                  <RefreshCw className={`h-4 w-4 mr-1 ${isSubmitting ? 'animate-spin' : ''}`} />
                  Reveal Winner
                </Button>
              )}
            </div>
          </CardContent>
        </div>
      </Card>
    </motion.div>
  );
}

export default function MyAuctionsPage() {
  const { isConnected, address } = useAccount();
  const [activeTab, setActiveTab] = useState("active");

  const { data: allAuctionIds = [], isLoading, refetch } = useAuctionList();

  if (!isConnected) {
    return (
      <div className="min-h-screen pt-24 pb-12">
        <div className="container mx-auto px-4">
          <Card className="max-w-lg mx-auto glass-panel">
            <CardHeader className="text-center">
              <CardTitle className="font-display text-2xl">Connect Wallet</CardTitle>
              <CardDescription>
                Connect your wallet to manage your auctions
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
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex items-center justify-between"
        >
          <div>
            <h1 className="font-display text-4xl font-bold mb-2">
              My <span className="text-gradient">Auctions</span>
            </h1>
            <p className="text-muted-foreground">
              Manage your auction listings
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => refetch()}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button asChild className="luxury-button">
              <Link to="/create">
                <Plus className="h-4 w-4 mr-2" />
                Create Auction
              </Link>
            </Button>
          </div>
        </motion.div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="ended">Ended</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {isLoading ? (
              <div className="grid gap-4">
                {[1, 2].map((i) => (
                  <Card key={i} className="glass-panel animate-pulse">
                    <CardContent className="p-6 h-40" />
                  </Card>
                ))}
              </div>
            ) : allAuctionIds.length === 0 ? (
              <Card className="glass-panel">
                <CardContent className="p-12 text-center">
                  <Settings className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="font-display text-xl font-bold mb-2">No Auctions Yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Create your first auction to start selling
                  </p>
                  <Button asChild className="luxury-button">
                    <Link to="/create">
                      <Plus className="mr-2 h-4 w-4" />
                      Create Auction
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {allAuctionIds.map((id) => (
                  <AuctionManageCard key={id} auctionId={id} userAddress={address!} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="ended" className="space-y-4">
            {isLoading ? (
              <div className="grid gap-4">
                {[1, 2].map((i) => (
                  <Card key={i} className="glass-panel animate-pulse">
                    <CardContent className="p-6 h-40" />
                  </Card>
                ))}
              </div>
            ) : (
              <div className="grid gap-4">
                {allAuctionIds.map((id) => (
                  <AuctionManageCard key={id} auctionId={id} userAddress={address!} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="all" className="space-y-4">
            {isLoading ? (
              <div className="grid gap-4">
                {[1, 2].map((i) => (
                  <Card key={i} className="glass-panel animate-pulse">
                    <CardContent className="p-6 h-40" />
                  </Card>
                ))}
              </div>
            ) : (
              <div className="grid gap-4">
                {allAuctionIds.map((id) => (
                  <AuctionManageCard key={id} auctionId={id} userAddress={address!} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
