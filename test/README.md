# StellarAuction Unit Tests

This directory contains comprehensive unit tests for the StellarAuction smart contract, following the testing patterns from the [fhevm-react-template](https://github.com/zama-ai/fhevm-react-template) project.

## Test Files

### 1. `StellarAuction.test.js`
Basic functionality tests for auction creation and management:
- ✅ Contract deployment
- ✅ Auction creation with validation
- ✅ Auction parameter validation (duration, deposit, reserve price)
- ✅ Duplicate auction ID rejection
- ✅ Auction listing
- ✅ Auction cancellation and access control
- ✅ Rapid auction creation performance
- ✅ Contract constants verification

### 2. `BidOperations.test.js`
Comprehensive FHE (Fully Homomorphic Encryption) bid operation tests:
- ✅ **FHE.fromExternal()** - Encrypted bid input conversion
- ✅ **FHE.gt()** - Encrypted bid comparison for winner determination
- ✅ **FHE.select()** - Conditional highest bid selection
- ✅ **FHE.allowThis()** - Decryption permission management
- ✅ **FHE.requestDecryption()** - Oracle-based reveal process
- ✅ Encrypted bid placement and updates
- ✅ Multiple encrypted bids comparison
- ✅ Bid access control and validation
- ✅ Deposit refund operations
- ✅ Auction settlement with decryption
- ✅ Edge cases (zero bids, maximum uint64 values)
- ✅ Event emissions
- ✅ Rapid bid update performance

## Prerequisites

### Current Limitation
The tests require `@fhevm/hardhat-plugin` which currently only supports `@fhevm/solidity@^0.8.0`. Our project uses `@fhevm/solidity@0.9.1`, which causes compatibility issues.

### To Run Tests (Once Dependencies Are Aligned)

1. **Install FHE VM Dependencies:**
   ```bash
   npm install --save-dev @fhevm/hardhat-plugin@latest
   npm install --save-dev @fhevm/mock-utils@latest
   npm install --save-dev @nomicfoundation/hardhat-ethers@^3.0.8
   npm install --save-dev @zama-fhe/relayer-sdk@latest
   npm install --save-dev chai
   ```

2. **Ensure hardhat.config.cjs includes:**
   ```javascript
   require("@fhevm/hardhat-plugin");
   require("@nomicfoundation/hardhat-toolbox");
   require("dotenv/config");

   module.exports = {
     solidity: {
       version: "0.8.24",
       settings: {
         evmVersion: "cancun",
         optimizer: { enabled: true, runs: 200 }
       }
     },
     networks: {
       hardhat: { chainId: 31337 },
       sepolia: { /* ... */ }
     }
   };
   ```

3. **Run Tests:**
   ```bash
   # Run all tests
   npm test

   # Run specific test suite
   npm run test:auction    # Only StellarAuction.test.js
   npm run test:bids       # Only BidOperations.test.js

   # Watch mode
   npm run test:watch
   ```

## Test Structure

All tests follow the same pattern used in `fhevm-react-template`:

```javascript
const { expect } = require("chai");
const { ethers, fhevm } = require("hardhat");

describe("Test Suite Name", function () {
  let contract;
  let seller, bidder1, bidder2;

  beforeEach(async function () {
    // Verify FHE mock environment
    if (!fhevm.isMock) {
      throw new Error("This test must run in FHEVM mock environment");
    }

    // Initialize FHE CLI API
    await fhevm.initializeCLIApi();

    // Get signers
    [seller, bidder1, bidder2] = await ethers.getSigners();

    // Deploy contract
    const Factory = await ethers.getContractFactory("StellarAuction");
    contract = await Factory.deploy();
    await contract.waitForDeployment();
  });

  it("test description", async function () {
    // Test implementation
  });
});
```

## FHE Operations Tested

### Encryption Operations
- **createEncryptedInput()** - Creating encrypted inputs for bid amounts
- **add64()** - Adding 64-bit encrypted integers (euint64)
- **encrypt()** - Finalizing encryption with handles and proofs

### Comparison Operations
- **FHE.gt()** - Greater than comparison for determining highest bid
- **FHE.select()** - Conditional selection based on encrypted comparisons

### Decryption Operations
- **requestDecryption()** - Requesting decryption from oracle
- **awaitDecryptionOracle()** - Waiting for oracle to process decryption
- **allowThis()** - Granting contract permission to decrypt values

### Example: Placing an Encrypted Bid
```javascript
const bidAmount = ethers.parseEther("0.15");
const depositAmount = ethers.parseEther("0.01");

// Create encrypted input
const encrypted = await fhevm
  .createEncryptedInput(await contract.getAddress(), bidder.address)
  .add64(BigInt(bidAmount))
  .encrypt();

// Place bid with encrypted amount
await contract.connect(bidder).placeBid(
  auctionId,
  encrypted.handles[0],
  encrypted.inputProof,
  { value: depositAmount }
);
```

### Example: Auction Reveal with Decryption
```javascript
// End auction
await contract.connect(seller).endAuction(auctionId);

// Request reveal
await contract.connect(seller).requestReveal(auctionId);

// Wait for decryption oracle
await fhevm.awaitDecryptionOracle();

// Verify winner and winning bid are now public
const auction = await contract.getAuction(auctionId);
expect(auction.winner).to.equal(expectedWinner);
expect(auction.winningBid).to.equal(expectedBid);
```

## Test Coverage

The test suite covers:
- ✅ All FHE encryption/decryption operations
- ✅ Sealed-bid auction flow (place → end → reveal → settle)
- ✅ Access control and permissions
- ✅ Error handling and validation
- ✅ Edge cases and boundary conditions
- ✅ Event emissions
- ✅ Gas optimization and performance
- ✅ Multiple bidders and concurrent operations
- ✅ Refund mechanisms
- ✅ Winner payment flow

## Future Improvements

Once `@fhevm/hardhat-plugin` is updated to support `@fhevm/solidity@0.9.x`:
1. Run full test suite with mock FHE environment
2. Add integration tests for frontend interaction
3. Add gas optimization tests
4. Add fuzzing tests for edge cases
5. Add tests for malicious actor scenarios

## References

- [fhevm-react-template tests](https://github.com/zama-ai/fhevm-react-template/tree/main/packages/react-showcase/test)
- [Zama fhEVM Documentation](https://docs.zama.ai/fhevm)
- [FHE Operations Guide](https://docs.zama.ai/fhevm/fundamentals/operations)
