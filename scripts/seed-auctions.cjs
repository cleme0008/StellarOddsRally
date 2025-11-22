const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Creating test auctions...\n");

  // Load deployment info
  const deploymentPath = path.join(__dirname, "../deployment.json");
  if (!fs.existsSync(deploymentPath)) {
    console.error("deployment.json not found. Deploy the contract first.");
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf-8"));
  const contractAddress = deployment.contractAddress;

  console.log("Contract address:", contractAddress);

  const StellarAuction = await hre.ethers.getContractFactory("StellarAuction");
  const contract = StellarAuction.attach(contractAddress);

  // Test auctions
  const testAuctions = [
    {
      auctionId: "AUCTION-001",
      itemName: "Rare Digital Artwork #1",
      itemDescription: "A unique generative art piece from the Chromatic Collection. One of only 10 editions.",
      itemImageUrl: "https://picsum.photos/seed/art1/400/400",
      reservePrice: hre.ethers.parseEther("0.01"),
      depositAmount: hre.ethers.parseEther("0.005"),
      duration: 3600 * 24 // 24 hours
    },
    {
      auctionId: "AUCTION-002",
      itemName: "Vintage NFT Domain",
      itemDescription: "Premium 3-letter .eth domain name with high liquidity potential.",
      itemImageUrl: "https://picsum.photos/seed/domain1/400/400",
      reservePrice: hre.ethers.parseEther("0.05"),
      depositAmount: hre.ethers.parseEther("0.01"),
      duration: 3600 * 48 // 48 hours
    },
    {
      auctionId: "AUCTION-003",
      itemName: "Limited Edition Game Item",
      itemDescription: "Legendary sword from CryptoQuest with +50 attack bonus. Only 100 ever minted.",
      itemImageUrl: "https://picsum.photos/seed/sword1/400/400",
      reservePrice: hre.ethers.parseEther("0.02"),
      depositAmount: hre.ethers.parseEther("0.005"),
      duration: 3600 * 72 // 72 hours
    }
  ];

  for (const auction of testAuctions) {
    try {
      console.log(`Creating auction: ${auction.auctionId}`);
      console.log(`  Item: ${auction.itemName}`);
      console.log(`  Reserve: ${hre.ethers.formatEther(auction.reservePrice)} ETH`);
      console.log(`  Deposit: ${hre.ethers.formatEther(auction.depositAmount)} ETH`);

      const tx = await contract.createAuction({
        auctionId: auction.auctionId,
        itemName: auction.itemName,
        itemDescription: auction.itemDescription,
        itemImageUrl: auction.itemImageUrl,
        reservePrice: auction.reservePrice,
        depositAmount: auction.depositAmount,
        duration: auction.duration
      });

      await tx.wait();
      console.log(`  ✓ Created successfully\n`);
    } catch (error) {
      if (error.message.includes("AuctionExists")) {
        console.log(`  ⚠ Auction already exists, skipping\n`);
      } else {
        console.error(`  ✗ Failed:`, error.message, "\n");
      }
    }
  }

  // List all auctions
  console.log("Current auctions:");
  const auctionIds = await contract.listAuctions();
  console.log(auctionIds);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
