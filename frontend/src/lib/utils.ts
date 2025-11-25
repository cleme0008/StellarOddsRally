import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format ETH value with proper decimals
 */
export function formatEth(wei: bigint, decimals: number = 4): string {
  const eth = Number(wei) / 1e18;
  return eth.toFixed(decimals);
}

/**
 * Parse ETH string to wei
 */
export function parseEthToWei(ethString: string): bigint {
  const eth = parseFloat(ethString);
  if (isNaN(eth)) return BigInt(0);
  return BigInt(Math.floor(eth * 1e18));
}

/**
 * Format address for display
 */
export function shortenAddress(address: string, chars: number = 4): string {
  if (!address) return "";
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

/**
 * Calculate time remaining from unix timestamp
 */
export function getTimeRemaining(endTime: number): {
  total: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
} {
  const now = Math.floor(Date.now() / 1000);
  const diff = endTime - now;

  if (diff <= 0) {
    return { total: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }

  const hours = Math.floor(diff / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  const seconds = diff % 60;

  return { total: diff, hours, minutes, seconds, isExpired: false };
}

/**
 * Format time remaining as string
 */
export function formatTimeRemaining(endTime: number): string {
  const { hours, minutes, seconds, isExpired } = getTimeRemaining(endTime);

  if (isExpired) return "Ended";

  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}
