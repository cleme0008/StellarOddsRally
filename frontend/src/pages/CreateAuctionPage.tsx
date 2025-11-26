import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAccount } from "wagmi";
import { motion } from "framer-motion";
import { Sparkles, Clock, Coins, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateAuction } from "@/hooks/useCreateAuction";
import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function CreateAuctionPage() {
  const navigate = useNavigate();
  const { isConnected, address } = useAccount();
  const { createAuction, isSubmitting, isSuccess } = useCreateAuction();

  const [formData, setFormData] = useState({
    itemName: "",
    itemDescription: "",
    itemImageUrl: "",
    reservePriceEth: "0.01",
    depositAmountEth: "0.005",
    durationHours: 24,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Generate unique auction ID
    const auctionId = `auction-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    const success = await createAuction({
      auctionId,
      itemName: formData.itemName,
      itemDescription: formData.itemDescription,
      itemImageUrl: formData.itemImageUrl,
      reservePriceEth: formData.reservePriceEth,
      depositAmountEth: formData.depositAmountEth,
      durationHours: formData.durationHours,
    });

    if (success) {
      // Navigate to auctions page after creation
      setTimeout(() => navigate("/auctions"), 2000);
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen pt-24 pb-12">
        <div className="container mx-auto px-4">
          <Card className="max-w-lg mx-auto glass-panel">
            <CardHeader className="text-center">
              <CardTitle className="font-display text-2xl">Connect Wallet</CardTitle>
              <CardDescription>
                Connect your wallet to create an auction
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
          className="max-w-2xl mx-auto"
        >
          <div className="text-center mb-8">
            <h1 className="font-display text-4xl font-bold mb-2">
              Create <span className="text-gradient">Auction</span>
            </h1>
            <p className="text-muted-foreground">
              List your item for a privacy-preserving sealed-bid auction
            </p>
          </div>

          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Auction Details
              </CardTitle>
              <CardDescription>
                Fill in the details for your auction. All bids will be encrypted using FHE.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="itemName">Item Name</Label>
                  <Input
                    id="itemName"
                    placeholder="e.g., Rare Digital Artwork #1"
                    value={formData.itemName}
                    onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="itemDescription">Description</Label>
                  <Textarea
                    id="itemDescription"
                    placeholder="Describe your item..."
                    value={formData.itemDescription}
                    onChange={(e) => setFormData({ ...formData, itemDescription: e.target.value })}
                    rows={4}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="itemImageUrl">Image URL</Label>
                  <div className="flex gap-2">
                    <ImageIcon className="h-5 w-5 text-muted-foreground mt-2" />
                    <Input
                      id="itemImageUrl"
                      placeholder="https://..."
                      value={formData.itemImageUrl}
                      onChange={(e) => setFormData({ ...formData, itemImageUrl: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="reservePrice">Reserve Price (ETH)</Label>
                    <div className="flex gap-2">
                      <Coins className="h-5 w-5 text-primary mt-2" />
                      <Input
                        id="reservePrice"
                        type="number"
                        step="0.001"
                        min="0"
                        value={formData.reservePriceEth}
                        onChange={(e) => setFormData({ ...formData, reservePriceEth: e.target.value })}
                        required
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Minimum bid amount</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="depositAmount">Required Deposit (ETH)</Label>
                    <div className="flex gap-2">
                      <Coins className="h-5 w-5 text-muted-foreground mt-2" />
                      <Input
                        id="depositAmount"
                        type="number"
                        step="0.001"
                        min="0.001"
                        value={formData.depositAmountEth}
                        onChange={(e) => setFormData({ ...formData, depositAmountEth: e.target.value })}
                        required
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Min 0.001 ETH</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (hours)</Label>
                  <div className="flex gap-2">
                    <Clock className="h-5 w-5 text-muted-foreground mt-2" />
                    <Input
                      id="duration"
                      type="number"
                      min="1"
                      max="720"
                      value={formData.durationHours}
                      onChange={(e) => setFormData({ ...formData, durationHours: parseInt(e.target.value) })}
                      required
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Between 1 hour and 30 days</p>
                </div>

                <Button
                  type="submit"
                  className="w-full luxury-button"
                  disabled={isSubmitting || !formData.itemName}
                >
                  {isSubmitting ? "Creating Auction..." : "Create Auction"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
