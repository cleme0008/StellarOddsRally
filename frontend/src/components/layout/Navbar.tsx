import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { ConnectButton } from "@rainbow-me/rainbowkit";

export function Navbar() {
  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl"
    >
      <div className="container mx-auto flex items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center gap-2 group">
          <Sparkles className="h-6 w-6 text-primary transition-transform group-hover:scale-110 group-hover:rotate-12" />
          <span className="font-display text-2xl font-bold text-gradient">
            StellarAuction
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <Link
            to="/auctions"
            className="text-foreground/80 hover:text-primary transition-colors font-medium"
          >
            Browse Auctions
          </Link>
          <Link
            to="/create"
            className="text-foreground/80 hover:text-primary transition-colors font-medium"
          >
            Create Auction
          </Link>
          <Link
            to="/my-bids"
            className="text-foreground/80 hover:text-primary transition-colors font-medium"
          >
            My Bids
          </Link>
          <Link
            to="/my-auctions"
            className="text-foreground/80 hover:text-primary transition-colors font-medium"
          >
            My Auctions
          </Link>
        </div>

        <ConnectButton />
      </div>
    </motion.nav>
  );
}
