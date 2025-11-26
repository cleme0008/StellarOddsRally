import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, Zap, Building2, Gem, Shield, Clock, TrendingUp } from "lucide-react";
import { BackgroundBeams } from "@/components/effects/BackgroundBeams";
import { Particles } from "@/components/effects/Particles";
import { ShimmerButton } from "@/components/effects/ShimmerButton";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <BackgroundBeams />
        <Particles />
        
        <div className="absolute inset-0 bg-gradient-radial from-primary/5 via-transparent to-transparent" />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 container mx-auto px-4 text-center"
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-block mb-6"
          >
            <Badge className="bg-primary/10 text-primary border-primary/20 px-4 py-2">
              <Lock className="h-3 w-3 mr-2" />
              Privacy-First Auctions
            </Badge>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="font-display text-5xl md:text-7xl lg:text-8xl font-bold mb-6 text-gradient glow-text"
          >
            StellarAuction
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-3xl mx-auto"
          >
            Experience the future of sealed-bid auctions with fully homomorphic encryption.
            Your bids remain private until the final reveal.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link to="/auctions">
              <ShimmerButton className="px-8 py-6 text-lg">
                <Gem className="mr-2 h-5 w-5" />
                Browse Auctions
              </ShimmerButton>
            </Link>
            <Link to="/create">
              <Button 
                variant="outline" 
                className="px-8 py-6 text-lg border-primary/20 hover:border-primary hover:bg-primary/5"
              >
                Create Auction
              </Button>
            </Link>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto"
          >
            <StatCard value="$1.2M+" label="Total Volume" icon={TrendingUp} />
            <StatCard value="500+" label="Auctions Completed" icon={Clock} />
            <StatCard value="99%" label="Success Rate" icon={Shield} />
          </motion.div>
        </motion.div>
      </section>
      
      {/* Features Section */}
      <section className="py-24 bg-background-secondary">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-4">
              Why Choose <span className="text-gradient">StellarAuction</span>?
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Built on cutting-edge technology to ensure privacy, fairness, and transparency
            </p>
          </motion.div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <FeatureCard
              icon={Lock}
              title="Sealed Bids"
              description="Your bid stays completely private until the auction ends, ensuring fair competition."
              delay={0}
            />
            <FeatureCard
              icon={Zap}
              title="Instant Settlement"
              description="Blockchain finality means automatic, trustless settlement in seconds."
              delay={0.1}
            />
            <FeatureCard
              icon={Building2}
              title="Trustless"
              description="No central authority controls your data. Smart contracts handle everything."
              delay={0.2}
            />
            <FeatureCard
              icon={Gem}
              title="Premium Items"
              description="NFTs, domains, and real-world assets—all in one elegant marketplace."
              delay={0.3}
            />
          </div>
        </div>
      </section>
      
      {/* CTA Section */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background" />
        <div className="container mx-auto px-4 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-6">
              Ready to Start?
            </h2>
            <p className="text-muted-foreground text-lg mb-8 max-w-2xl mx-auto">
              Join the future of privacy-preserving auctions today
            </p>
            <Link to="/auctions">
              <ShimmerButton className="px-12 py-6 text-xl">
                Explore Auctions
              </ShimmerButton>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

function StatCard({ value, label, icon: Icon }: { value: string; label: string; icon: any }) {
  return (
    <Card className="glass-panel p-6 text-center group hover:border-primary/30 transition-all">
      <Icon className="h-8 w-8 text-primary mx-auto mb-4 group-hover:scale-110 transition-transform" />
      <div className="font-mono text-3xl font-bold text-gradient mb-2">{value}</div>
      <div className="text-muted-foreground">{label}</div>
    </Card>
  );
}

function FeatureCard({ 
  icon: Icon, 
  title, 
  description, 
  delay 
}: { 
  icon: any; 
  title: string; 
  description: string; 
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay }}
    >
      <Card className="auction-card p-6 h-full">
        <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
          <Icon className="h-6 w-6 text-primary" />
        </div>
        <h3 className="font-display text-xl font-bold mb-2">{title}</h3>
        <p className="text-muted-foreground">{description}</p>
      </Card>
    </motion.div>
  );
}
