import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, Filter, Clock, Lock, Plus, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BorderBeam } from "@/components/effects/BorderBeam";
import { useAuctions, useAuctionList } from "@/hooks/useAuctions";
import { AuctionStatus } from "@/config/contracts";
import { formatEth, formatTimeRemaining, getTimeRemaining } from "@/lib/utils";

function AuctionCardSkeleton() {
  return (
    <Card className="auction-card animate-pulse">
      <div className="aspect-[4/3] bg-muted rounded-t-xl" />
      <div className="p-6 space-y-4">
        <div className="h-6 bg-muted rounded w-3/4" />
        <div className="flex justify-between">
          <div className="h-8 bg-muted rounded w-20" />
          <div className="h-8 bg-muted rounded w-24" />
        </div>
        <div className="h-4 bg-muted rounded w-1/2" />
        <div className="h-10 bg-muted rounded" />
      </div>
    </Card>
  );
}

interface AuctionCardProps {
  auction: {
    id: string;
    itemName: string;
    itemImageUrl: string;
    reservePrice: bigint;
    bidCount: bigint;
    endTime: bigint;
    status: number;
  };
  delay: number;
}

function AuctionCard({ auction, delay }: AuctionCardProps) {
  const timeRemaining = getTimeRemaining(Number(auction.endTime));
  const isActive = auction.status === AuctionStatus.Active && timeRemaining.total > 0;
  const isEnded = auction.status === AuctionStatus.Ended || timeRemaining.total <= 0;
  const isCancelled = auction.status === AuctionStatus.Cancelled;

  const statusBadge = () => {
    if (isCancelled) {
      return (
        <Badge variant="destructive" className="border-0">
          Cancelled
        </Badge>
      );
    }
    if (isEnded) {
      return (
        <Badge variant="secondary" className="border-0">
          Ended
        </Badge>
      );
    }
    return (
      <Badge className="bg-success/90 text-white border-0">
        <span className="animate-glow-pulse mr-1">●</span>
        Active
      </Badge>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
    >
      <Link to={`/auction/${auction.id}`}>
        <Card className="auction-card group">
          <BorderBeam />

          <div className="relative overflow-hidden rounded-t-xl aspect-[4/3]">
            {auction.itemImageUrl ? (
              <img
                src={auction.itemImageUrl}
                alt={auction.itemName}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                <Lock className="h-12 w-12 text-primary/40" />
              </div>
            )}
            <div className="absolute top-3 right-3">
              {statusBadge()}
            </div>
          </div>

          <div className="p-6 space-y-4">
            <h3 className="font-display text-xl font-bold group-hover:text-primary transition-colors line-clamp-1">
              {auction.itemName}
            </h3>

            <div className="flex items-center justify-between text-sm">
              <div>
                <div className="text-muted-foreground mb-1">Reserve Price</div>
                <div className="font-mono text-lg font-bold text-primary">
                  {formatEth(auction.reservePrice)} ETH
                </div>
              </div>
              <div className="text-right">
                <div className="text-muted-foreground mb-1">
                  {isActive ? "Time Left" : "Status"}
                </div>
                <div className="font-mono font-bold flex items-center gap-1 justify-end">
                  {isActive ? (
                    <>
                      <Clock className="h-4 w-4 text-primary animate-glow-pulse" />
                      {formatTimeRemaining(Number(auction.endTime))}
                    </>
                  ) : (
                    <span className="text-muted-foreground">
                      {isEnded ? "Auction Ended" : "Cancelled"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="h-4 w-4 text-primary" />
              <span>{Number(auction.bidCount)} sealed bids</span>
            </div>

            <Button className="w-full luxury-button" disabled={!isActive}>
              {isActive ? "Place Bid" : isEnded ? "View Results" : "Cancelled"}
            </Button>
          </div>
        </Card>
      </Link>
    </motion.div>
  );
}

export default function AuctionsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "ended">("all");

  const { data: auctionIds = [], isLoading: isLoadingIds, refetch } = useAuctionList();
  const { data: auctions = [], isLoading: isLoadingAuctions } = useAuctions(auctionIds);

  const isLoading = isLoadingIds || isLoadingAuctions;

  // Filter auctions
  const filteredAuctions = useMemo(() => {
    return auctions.filter((auction) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!auction.itemName.toLowerCase().includes(query)) {
          return false;
        }
      }

      // Status filter
      const timeRemaining = getTimeRemaining(Number(auction.endTime));
      const isActive = auction.status === AuctionStatus.Active && timeRemaining.total > 0;

      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "ended" && isActive) return false;

      return true;
    });
  }, [auctions, searchQuery, statusFilter]);

  return (
    <div className="min-h-screen pt-24 pb-12">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <h1 className="font-display text-4xl md:text-5xl font-bold mb-4">
            Live <span className="text-gradient">Auctions</span>
          </h1>
          <p className="text-muted-foreground text-lg">
            Browse active sealed-bid auctions and place your encrypted bids
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8 flex flex-col md:flex-row gap-4"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search auctions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={statusFilter === "all" ? "default" : "outline"}
              onClick={() => setStatusFilter("all")}
              className={statusFilter === "all" ? "luxury-button" : "border-primary/20 hover:border-primary"}
            >
              All
            </Button>
            <Button
              variant={statusFilter === "active" ? "default" : "outline"}
              onClick={() => setStatusFilter("active")}
              className={statusFilter === "active" ? "luxury-button" : "border-primary/20 hover:border-primary"}
            >
              Active
            </Button>
            <Button
              variant={statusFilter === "ended" ? "default" : "outline"}
              onClick={() => setStatusFilter("ended")}
              className={statusFilter === "ended" ? "luxury-button" : "border-primary/20 hover:border-primary"}
            >
              Ended
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => refetch()}
              className="border-primary/20 hover:border-primary"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </motion.div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <AuctionCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredAuctions.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <Lock className="h-16 w-16 mx-auto mb-6 text-muted-foreground" />
            <h2 className="font-display text-2xl font-bold mb-2">No Auctions Found</h2>
            <p className="text-muted-foreground mb-6">
              {searchQuery
                ? "No auctions match your search"
                : "There are no auctions yet. Be the first to create one!"}
            </p>
            <Button asChild className="luxury-button">
              <Link to="/create">
                <Plus className="mr-2 h-4 w-4" />
                Create Auction
              </Link>
            </Button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAuctions.map((auction, index) => (
              <AuctionCard
                key={auction.id}
                auction={auction}
                delay={index * 0.1}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
