const { expect } = require("chai");
const { ethers, fhevm } = require("hardhat");

describe("StellarAuction - Basic Functionality Tests", function () {
  let contract;
  let seller, bidder1, bidder2, bidder3;

  beforeEach(async function () {
    if (!fhevm.isMock) {
      throw new Error("This test must run in FHEVM mock environment");
    }

    await fhevm.initializeCLIApi();
    [seller, bidder1, bidder2, bidder3] = await ethers.getSigners();

    const Factory = await ethers.getContractFactory("StellarAuction");
    const deployed = await Factory.deploy();
    await deployed.waitForDeployment();
    contract = deployed;
  });

  it("should deploy contract successfully", async function () {
    expect(await contract.getAddress()).to.be.properAddress;
    console.log("✅ Contract deployed at:", await contract.getAddress());
  });

  it("should create auction with correct parameters", async function () {
    const auctionInput = {
      auctionId: "test-auction-1",
      itemName: "Rare NFT",
      itemDescription: "A unique digital collectible",
      itemImageUrl: "https://example.com/image.png",
      reservePrice: ethers.parseEther("0.1"),
      depositAmount: ethers.parseEther("0.01"),
      duration: 3600 // 1 hour
    };

    await contract.connect(seller).createAuction(auctionInput);

    const auction = await contract.getAuction(auctionInput.auctionId);
    expect(auction.seller).to.equal(seller.address);
    expect(auction.itemName).to.equal(auctionInput.itemName);
    expect(auction.reservePrice).to.equal(auctionInput.reservePrice);
    expect(auction.status).to.equal(0); // AuctionStatus.Active

    console.log("✅ Auction created successfully");
  });

  it("should reject auction creation with invalid duration", async function () {
    const auctionInput = {
      auctionId: "test-auction-2",
      itemName: "Test Item",
      itemDescription: "Description",
      itemImageUrl: "https://example.com/image.png",
      reservePrice: ethers.parseEther("0.1"),
      depositAmount: ethers.parseEther("0.01"),
      duration: 1800 // 30 minutes - below MIN_DURATION
    };

    await expect(
      contract.connect(seller).createAuction(auctionInput)
    ).to.be.revertedWithCustomError(contract, "InvalidDuration");

    console.log("✅ Invalid duration rejected");
  });

  it("should reject auction creation with insufficient deposit", async function () {
    const auctionInput = {
      auctionId: "test-auction-3",
      itemName: "Test Item",
      itemDescription: "Description",
      itemImageUrl: "https://example.com/image.png",
      reservePrice: ethers.parseEther("0.1"),
      depositAmount: ethers.parseEther("0.0005"), // Below MIN_DEPOSIT
      duration: 3600
    };

    await expect(
      contract.connect(seller).createAuction(auctionInput)
    ).to.be.revertedWithCustomError(contract, "DepositTooLow");

    console.log("✅ Insufficient deposit rejected");
  });

  it("should reject duplicate auction IDs", async function () {
    const auctionInput = {
      auctionId: "duplicate-test",
      itemName: "Test Item",
      itemDescription: "Description",
      itemImageUrl: "https://example.com/image.png",
      reservePrice: ethers.parseEther("0.1"),
      depositAmount: ethers.parseEther("0.01"),
      duration: 3600
    };

    await contract.connect(seller).createAuction(auctionInput);

    await expect(
      contract.connect(seller).createAuction(auctionInput)
    ).to.be.revertedWithCustomError(contract, "AuctionExists");

    console.log("✅ Duplicate auction ID rejected");
  });

  it("should list all auction IDs", async function () {
    const auctionIds = ["auction-1", "auction-2", "auction-3"];

    for (const auctionId of auctionIds) {
      const auctionInput = {
        auctionId,
        itemName: `Item ${auctionId}`,
        itemDescription: "Description",
        itemImageUrl: "https://example.com/image.png",
        reservePrice: ethers.parseEther("0.1"),
        depositAmount: ethers.parseEther("0.01"),
        duration: 3600
      };
      await contract.connect(seller).createAuction(auctionInput);
    }

    const listedIds = await contract.getAuctionIds();
    expect(listedIds.length).to.equal(auctionIds.length);
    expect(listedIds).to.include.members(auctionIds);

    console.log("✅ Auction listing works correctly");
  });

  it("should allow seller to cancel auction before bids", async function () {
    const auctionInput = {
      auctionId: "cancel-test",
      itemName: "Test Item",
      itemDescription: "Description",
      itemImageUrl: "https://example.com/image.png",
      reservePrice: ethers.parseEther("0.1"),
      depositAmount: ethers.parseEther("0.01"),
      duration: 3600
    };

    await contract.connect(seller).createAuction(auctionInput);
    await contract.connect(seller).cancelAuction(auctionInput.auctionId);

    const auction = await contract.getAuction(auctionInput.auctionId);
    expect(auction.status).to.equal(4); // AuctionStatus.Cancelled

    console.log("✅ Auction cancellation works");
  });

  it("should reject cancellation by non-seller", async function () {
    const auctionInput = {
      auctionId: "cancel-test-2",
      itemName: "Test Item",
      itemDescription: "Description",
      itemImageUrl: "https://example.com/image.png",
      reservePrice: ethers.parseEther("0.1"),
      depositAmount: ethers.parseEther("0.01"),
      duration: 3600
    };

    await contract.connect(seller).createAuction(auctionInput);

    await expect(
      contract.connect(bidder1).cancelAuction(auctionInput.auctionId)
    ).to.be.revertedWithCustomError(contract, "OnlySeller");

    console.log("✅ Non-seller cannot cancel auction");
  });

  it("should handle rapid auction creations", async function () {
    const startTime = Date.now();

    for (let i = 0; i < 10; i++) {
      const auctionInput = {
        auctionId: `rapid-auction-${i}`,
        itemName: `Item ${i}`,
        itemDescription: "Description",
        itemImageUrl: "https://example.com/image.png",
        reservePrice: ethers.parseEther("0.1"),
        depositAmount: ethers.parseEther("0.01"),
        duration: 3600
      };
      await contract.connect(seller).createAuction(auctionInput);
    }

    const endTime = Date.now();
    const duration = endTime - startTime;

    const listedIds = await contract.getAuctionIds();
    expect(listedIds.length).to.equal(10);
    expect(duration).to.be.lessThan(15000); // Should complete in under 15 seconds

    console.log(`✅ Rapid auction creation completed in ${duration}ms`);
  });

  it("should verify contract constants", async function () {
    const minDuration = await contract.MIN_DURATION();
    const maxDuration = await contract.MAX_DURATION();
    const minDeposit = await contract.MIN_DEPOSIT();

    expect(minDuration).to.equal(3600); // 1 hour
    expect(maxDuration).to.equal(30 * 24 * 3600); // 30 days
    expect(minDeposit).to.equal(ethers.parseEther("0.001"));

    console.log("✅ Contract constants verified");
  });
});
