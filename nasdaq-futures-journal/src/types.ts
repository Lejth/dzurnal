/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Trade {
  id: string;
  date: string; // ISO string
  symbol: string; // e.g., "NQ"
  type: 'LONG' | 'SHORT';
  quantity: number;
  pnl: number;
  notes?: string;
  isWin: boolean;
  rrRatio: number;
  accountType: 'FUNDED' | 'EVAL';
  outcome: 'W' | 'L' | 'BE';
  riskAmount: number;
}

export interface Challenge {
  id: string;
  date: string;
  cost: number;
  name: string; // e.g., "Apex 50k", "Topstep 150k"
  passed: boolean;
}

export interface Payout {
  id: string;
  date: string;
  amount: number;
  account: string;
}

export interface TradingStats {
  totalPnL: number;
  totalTrades: number;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  largestWin: number;
  largestLoss: number;
  profitFactor: number;
  avgRR: number;
  sessionPnL: number;
  totalEquity: number;
  totalChallengeCost: number;
  totalPayouts: number;
}
