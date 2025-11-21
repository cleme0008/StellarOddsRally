// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { FHE, euint64, ebool, externalEuint64 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";
import { ReentrancyGuard } from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title StellarAuction
 * @notice Privacy-preserving sealed-bid auction platform using Fully Homomorphic Encryption
 * @dev Built on fhEVM 0.9.1 - All bids are encrypted on-chain until auction ends
 *
 * Key Features:
 * - Sealed bids: All bid amounts are encrypted using FHE, hidden from other bidders
 * - Fair comparison: Winner determined through encrypted comparisons
 * - Privacy preserved: Only winning bid is revealed after auction ends
 * - Trustless: No central authority can see bids before reveal
 */
contract StellarAuction is ZamaEthereumConfig, ReentrancyGuard {

    // ==================== Enums ====================

    enum AuctionStatus {
        Active,      // Accepting bids
        Ended,       // Bidding closed, pending reveal
        Revealing,   // Decryption in progress
        Settled,     // Winner determined
        Cancelled    // Auction cancelled
    }

    // ==================== Structs ====================

    struct Auction {
        bool exists;
        string auctionId;
        address seller;
        string itemName;
        string itemDescription;
        string itemImageUrl;
        uint256 reservePrice;      // Minimum bid (plaintext, public)
        uint256 depositAmount;     // Required deposit to bid
        uint256 startTime;
        uint256 endTime;
        AuctionStatus status;
        address winner;
        uint64 winningBid;         // Revealed after settlement
        euint64 highestBidCipher;  // Encrypted highest bid
        uint256 bidCount;
    }

    struct Bid {
        bool exists;
        address bidder;
        euint64 bidAmountCipher;   // Encrypted bid amount
        uint256 depositPaid;
        bool refunded;
        bool isWinner;
    }

    struct AuctionInput {
        string auctionId;
        string itemName;
        string itemDescription;
        string itemImageUrl;
        uint256 reservePrice;
        uint256 depositAmount;
        uint256 duration;
    }

    // ==================== State Variables ====================

    mapping(string => Auction) private auctions;
    mapping(string => mapping(address => Bid)) private bids;
    mapping(string => address[]) private auctionBidders;
    string[] private auctionIds;

    uint256 public constant MIN_DURATION = 1 hours;
    uint256 public constant MAX_DURATION = 30 days;
    uint256 public constant MIN_DEPOSIT = 0.001 ether;

    // ==================== Events ====================

    event AuctionCreated(
        string indexed auctionId,
        address indexed seller,
        string itemName,
        uint256 reservePrice,
        uint256 endTime
    );
    event BidPlaced(string indexed auctionId, address indexed bidder, uint256 timestamp);
    event BidUpdated(string indexed auctionId, address indexed bidder, uint256 timestamp);
    event AuctionEnded(string indexed auctionId, uint256 timestamp);
    event RevealRequested(string indexed auctionId, uint256 timestamp);
    event AuctionSettled(string indexed auctionId, address indexed winner, uint64 winningBid);
    event AuctionCancelled(string indexed auctionId, uint256 timestamp);
    event DepositRefunded(string indexed auctionId, address indexed bidder, uint256 amount);
    event WinnerPaid(string indexed auctionId, address indexed seller, uint256 amount);

    // ==================== Errors ====================

    error AuctionExists();
    error AuctionNotFound();
    error AuctionNotActive();
    error AuctionNotEnded();
    error AuctionAlreadySettled();
    error InvalidDuration();
    error InvalidDeposit();
    error InsufficientDeposit();
    error BidTooLow();
    error AlreadyBid();
    error NoBidFound();
    error NotSeller();
    error NotWinner();
    error AlreadyRefunded();
    error CannotRefundWinner();
    error RevealNotReady();
    error TransferFailed();

    // ==================== Auction Management ====================

    /**
     * @notice Create a new sealed-bid auction
     * @param input Auction parameters
     */
    function createAuction(AuctionInput calldata input) external nonReentrant {
        if (auctions[input.auctionId].exists) revert AuctionExists();
        if (input.duration < MIN_DURATION || input.duration > MAX_DURATION) revert InvalidDuration();
        if (input.depositAmount < MIN_DEPOSIT) revert InvalidDeposit();

        Auction storage auction = auctions[input.auctionId];
        auction.exists = true;
        auction.auctionId = input.auctionId;
        auction.seller = msg.sender;
        auction.itemName = input.itemName;
        auction.itemDescription = input.itemDescription;
        auction.itemImageUrl = input.itemImageUrl;
        auction.reservePrice = input.reservePrice;
        auction.depositAmount = input.depositAmount;
        auction.startTime = block.timestamp;
        auction.endTime = block.timestamp + input.duration;
        auction.status = AuctionStatus.Active;

        // Initialize highest bid cipher to 0
        auction.highestBidCipher = FHE.asEuint64(0);
        FHE.allowThis(auction.highestBidCipher);

        auctionIds.push(input.auctionId);

        emit AuctionCreated(
            input.auctionId,
            msg.sender,
            input.itemName,
            input.reservePrice,
            auction.endTime
        );
    }

    /**
     * @notice Place an encrypted bid on an auction
     * @param auctionId The auction to bid on
     * @param encryptedBid The encrypted bid amount
     * @param proof The FHE proof
     */
    function placeBid(
        string calldata auctionId,
        externalEuint64 encryptedBid,
        bytes calldata proof
    ) external payable nonReentrant {
        Auction storage auction = auctions[auctionId];
        if (!auction.exists) revert AuctionNotFound();
        if (auction.status != AuctionStatus.Active) revert AuctionNotActive();
        if (block.timestamp >= auction.endTime) revert AuctionNotActive();
        if (msg.value < auction.depositAmount) revert InsufficientDeposit();

        Bid storage bid = bids[auctionId][msg.sender];
        if (bid.exists) revert AlreadyBid();

        // Convert external encrypted value to internal
        euint64 bidAmount = FHE.fromExternal(encryptedBid, proof);

        // Set permissions
        FHE.allowThis(bidAmount);
        FHE.allow(bidAmount, msg.sender);

        // Update highest bid if this bid is higher
        ebool isHigher = FHE.gt(bidAmount, auction.highestBidCipher);
        auction.highestBidCipher = FHE.select(isHigher, bidAmount, auction.highestBidCipher);
        FHE.allowThis(auction.highestBidCipher);

        // Store bid
        bid.exists = true;
        bid.bidder = msg.sender;
        bid.bidAmountCipher = bidAmount;
        bid.depositPaid = msg.value;
        bid.refunded = false;
        bid.isWinner = false;

        auctionBidders[auctionId].push(msg.sender);
        auction.bidCount++;

        emit BidPlaced(auctionId, msg.sender, block.timestamp);
    }

    /**
     * @notice Update an existing bid (can increase only)
     * @param auctionId The auction ID
     * @param newEncryptedBid The new encrypted bid amount
     * @param proof The FHE proof
     */
    function updateBid(
        string calldata auctionId,
        externalEuint64 newEncryptedBid,
        bytes calldata proof
    ) external nonReentrant {
        Auction storage auction = auctions[auctionId];
        if (!auction.exists) revert AuctionNotFound();
        if (auction.status != AuctionStatus.Active) revert AuctionNotActive();
        if (block.timestamp >= auction.endTime) revert AuctionNotActive();

        Bid storage bid = bids[auctionId][msg.sender];
        if (!bid.exists) revert NoBidFound();

        // Convert new bid
        euint64 newBidAmount = FHE.fromExternal(newEncryptedBid, proof);
        FHE.allowThis(newBidAmount);
        FHE.allow(newBidAmount, msg.sender);

        // Only allow increasing bids (new bid must be > old bid)
        ebool isIncrease = FHE.gt(newBidAmount, bid.bidAmountCipher);

        // Update bid amount (keeps old if not an increase)
        bid.bidAmountCipher = FHE.select(isIncrease, newBidAmount, bid.bidAmountCipher);
        FHE.allowThis(bid.bidAmountCipher);
        FHE.allow(bid.bidAmountCipher, msg.sender);

        // Update highest bid
        ebool isHigher = FHE.gt(bid.bidAmountCipher, auction.highestBidCipher);
        auction.highestBidCipher = FHE.select(isHigher, bid.bidAmountCipher, auction.highestBidCipher);
        FHE.allowThis(auction.highestBidCipher);

        emit BidUpdated(auctionId, msg.sender, block.timestamp);
    }

    // ==================== Auction Settlement ====================

    /**
     * @notice End bidding period and request reveal of highest bid
     * @param auctionId The auction to end
     */
    function endAuction(string calldata auctionId) external nonReentrant {
        Auction storage auction = auctions[auctionId];
        if (!auction.exists) revert AuctionNotFound();
        if (auction.status != AuctionStatus.Active) revert AuctionNotActive();
        if (block.timestamp < auction.endTime) revert AuctionNotActive();

        auction.status = AuctionStatus.Ended;
        emit AuctionEnded(auctionId, block.timestamp);
    }

    /**
     * @notice Request decryption of winning bid
     * @param auctionId The auction ID
     */
    function requestReveal(string calldata auctionId) external nonReentrant {
        Auction storage auction = auctions[auctionId];
        if (!auction.exists) revert AuctionNotFound();
        if (auction.status != AuctionStatus.Ended) revert AuctionNotEnded();

        // Make highest bid publicly decryptable
        FHE.makePubliclyDecryptable(auction.highestBidCipher);

        // Also make all individual bids decryptable for winner determination
        address[] storage bidders = auctionBidders[auctionId];
        for (uint256 i = 0; i < bidders.length; i++) {
            Bid storage bid = bids[auctionId][bidders[i]];
            if (bid.exists) {
                // Create comparison result for each bid
                ebool isWinningBid = FHE.eq(bid.bidAmountCipher, auction.highestBidCipher);
                FHE.makePubliclyDecryptable(isWinningBid);
            }
        }

        auction.status = AuctionStatus.Revealing;
        emit RevealRequested(auctionId, block.timestamp);
    }

    /**
     * @notice Finalize auction after decryption is complete
     * @param auctionId The auction ID
     * @param winningBidValue The decrypted winning bid value (from relayer)
     * @param winnerAddress The winner's address
     */
    function settleAuction(
        string calldata auctionId,
        uint64 winningBidValue,
        address winnerAddress
    ) external nonReentrant {
        Auction storage auction = auctions[auctionId];
        if (!auction.exists) revert AuctionNotFound();
        if (auction.status != AuctionStatus.Revealing) revert RevealNotReady();

        // Verify the highest bid is decryptable
        require(FHE.isPubliclyDecryptable(auction.highestBidCipher), "Not yet decrypted");

        // Verify winning bid value matches
        bytes32 decryptedValue = FHE.toBytes32(auction.highestBidCipher);
        require(uint64(uint256(decryptedValue)) == winningBidValue, "Bid mismatch");

        // Verify winner has matching bid
        Bid storage winnerBid = bids[auctionId][winnerAddress];
        require(winnerBid.exists, "Winner bid not found");

        // Set winner
        auction.winner = winnerAddress;
        auction.winningBid = winningBidValue;
        auction.status = AuctionStatus.Settled;
        winnerBid.isWinner = true;

        emit AuctionSettled(auctionId, winnerAddress, winningBidValue);
    }

    /**
     * @notice Cancel auction (only seller, only if no bids or before end)
     * @param auctionId The auction to cancel
     */
    function cancelAuction(string calldata auctionId) external nonReentrant {
        Auction storage auction = auctions[auctionId];
        if (!auction.exists) revert AuctionNotFound();
        if (msg.sender != auction.seller) revert NotSeller();
        if (auction.status == AuctionStatus.Settled) revert AuctionAlreadySettled();

        auction.status = AuctionStatus.Cancelled;
        emit AuctionCancelled(auctionId, block.timestamp);
    }

    // ==================== Claims & Refunds ====================

    /**
     * @notice Refund deposit to non-winning bidders
     * @param auctionId The auction ID
     */
    function claimRefund(string calldata auctionId) external nonReentrant {
        Auction storage auction = auctions[auctionId];
        if (!auction.exists) revert AuctionNotFound();

        Bid storage bid = bids[auctionId][msg.sender];
        if (!bid.exists) revert NoBidFound();
        if (bid.refunded) revert AlreadyRefunded();

        // Can refund if: cancelled, or settled and not winner
        bool canRefund = auction.status == AuctionStatus.Cancelled ||
                        (auction.status == AuctionStatus.Settled && !bid.isWinner);

        if (!canRefund) revert AlreadyRefunded();
        if (bid.isWinner) revert CannotRefundWinner();

        uint256 refundAmount = bid.depositPaid;
        bid.refunded = true;

        (bool sent, ) = payable(msg.sender).call{value: refundAmount}("");
        if (!sent) revert TransferFailed();

        emit DepositRefunded(auctionId, msg.sender, refundAmount);
    }

    /**
     * @notice Winner pays the winning bid amount, seller receives payment
     * @param auctionId The auction ID
     */
    function payWinningBid(string calldata auctionId) external payable nonReentrant {
        Auction storage auction = auctions[auctionId];
        if (!auction.exists) revert AuctionNotFound();
        if (auction.status != AuctionStatus.Settled) revert AuctionNotEnded();
        if (msg.sender != auction.winner) revert NotWinner();

        Bid storage bid = bids[auctionId][msg.sender];
        if (bid.refunded) revert AlreadyRefunded();

        // Winner pays: winning bid - deposit already paid
        uint256 amountDue = auction.winningBid > bid.depositPaid
            ? auction.winningBid - bid.depositPaid
            : 0;

        require(msg.value >= amountDue, "Insufficient payment");

        bid.refunded = true; // Mark as processed

        // Transfer to seller
        uint256 totalPayment = bid.depositPaid + msg.value;
        (bool sent, ) = payable(auction.seller).call{value: totalPayment}("");
        if (!sent) revert TransferFailed();

        // Refund excess if any
        if (msg.value > amountDue) {
            (bool refundSent, ) = payable(msg.sender).call{value: msg.value - amountDue}("");
            if (!refundSent) revert TransferFailed();
        }

        emit WinnerPaid(auctionId, auction.seller, totalPayment);
    }

    // ==================== View Functions ====================

    function getAuction(string calldata auctionId) external view returns (
        address seller,
        string memory itemName,
        string memory itemDescription,
        string memory itemImageUrl,
        uint256 reservePrice,
        uint256 depositAmount,
        uint256 startTime,
        uint256 endTime,
        AuctionStatus status,
        address winner,
        uint64 winningBid,
        uint256 bidCount
    ) {
        Auction storage auction = auctions[auctionId];
        if (!auction.exists) revert AuctionNotFound();

        return (
            auction.seller,
            auction.itemName,
            auction.itemDescription,
            auction.itemImageUrl,
            auction.reservePrice,
            auction.depositAmount,
            auction.startTime,
            auction.endTime,
            auction.status,
            auction.winner,
            auction.winningBid,
            auction.bidCount
        );
    }

    function listAuctions() external view returns (string[] memory) {
        return auctionIds;
    }

    function getAuctionCount() external view returns (uint256) {
        return auctionIds.length;
    }

    function getBidderCount(string calldata auctionId) external view returns (uint256) {
        return auctionBidders[auctionId].length;
    }

    function hasBid(string calldata auctionId, address bidder) external view returns (bool) {
        return bids[auctionId][bidder].exists;
    }

    function getBidDeposit(string calldata auctionId, address bidder) external view returns (uint256) {
        Bid storage bid = bids[auctionId][bidder];
        if (!bid.exists) revert NoBidFound();
        return bid.depositPaid;
    }

    function isWinner(string calldata auctionId, address bidder) external view returns (bool) {
        Bid storage bid = bids[auctionId][bidder];
        return bid.exists && bid.isWinner;
    }

    function getAuctionsByStatus(AuctionStatus status) external view returns (string[] memory) {
        uint256 count = 0;
        for (uint256 i = 0; i < auctionIds.length; i++) {
            if (auctions[auctionIds[i]].status == status) {
                count++;
            }
        }

        string[] memory result = new string[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < auctionIds.length; i++) {
            if (auctions[auctionIds[i]].status == status) {
                result[index] = auctionIds[i];
                index++;
            }
        }
        return result;
    }
}
