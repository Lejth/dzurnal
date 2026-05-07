/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Trade, TradingStats, Challenge, Payout } from '../types';
import { startOfMonth, format, startOfYear, isSameMonth, isSameYear, parseISO } from 'date-fns';

export function calculateStats(trades: Trade[], challenges: Challenge[] = [], payouts: Payout[] = [], startingCapital: number = 50000): TradingStats {
  if (trades.length === 0) {
    return {
      totalPnL: 0,
      totalTrades: 0,
      winRate: 0,
      avgWin: 0,
      avgLoss: 0,
      largestWin: 0,
      largestLoss: 0,
      profitFactor: 0,
      avgRR: 0,
      sessionPnL: 0,
      totalEquity: startingCapital,
      totalChallengeCost: 0,
      totalPayouts: 0
    };
  }

  const wins = trades.filter(t => t.isWin);
  const losses = trades.filter(t => !t.isWin);
  
  const totalPnL = trades.reduce((acc, t) => acc + t.pnl, 0);
  const totalWins = wins.reduce((acc, t) => acc + t.pnl, 0);
  const totalLosses = Math.abs(losses.reduce((acc, t) => acc + t.pnl, 0));
  const totalRR = trades.reduce((acc, t) => acc + (t.rrRatio || 0), 0);

  // Session PnL (today's trades)
  const todayStr = new Date().toISOString().split('T')[0];
  const sessionPnL = trades
    .filter(t => t.date === todayStr)
    .reduce((acc, t) => acc + t.pnl, 0);

  const totalChallengeCost = challenges.reduce((acc, c) => acc + c.cost, 0);
  const totalPayouts = payouts.reduce((acc, p) => acc + p.amount, 0);
  
  // Total equity is accounting for starting capital, plus trading pnl, minus costs, minus payouts (withdrawals)
  const totalEquity = startingCapital + totalPnL - totalChallengeCost - totalPayouts;

  return {
    totalPnL,
    totalTrades: trades.length,
    winRate: wins.length / trades.length,
    avgWin: wins.length > 0 ? totalWins / wins.length : 0,
    avgLoss: losses.length > 0 ? totalLosses / losses.length : 0,
    largestWin: Math.max(...trades.map(t => t.pnl), 0),
    largestLoss: Math.min(...trades.map(t => t.pnl), 0),
    profitFactor: totalLosses > 0 ? totalWins / totalLosses : totalWins > 0 ? Infinity : 0,
    avgRR: totalRR / trades.length,
    sessionPnL,
    totalEquity,
    totalChallengeCost,
    totalPayouts
  };
}

export function groupTradesByMonth(trades: Trade[]) {
  const groups: Record<string, Trade[]> = {};
  trades.forEach(trade => {
    const month = trade.date.substring(0, 7);
    if (!groups[month]) groups[month] = [];
    groups[month].push(trade);
  });
  return Object.entries(groups)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, monthTrades]) => {
      const wins = monthTrades.filter(t => t.isWin);
      const pnl = monthTrades.reduce((acc, t) => acc + t.pnl, 0);
      const winRate = monthTrades.length > 0 ? (wins.length / monthTrades.length) * 100 : 0;
      const avgRR = monthTrades.length > 0 
        ? monthTrades.reduce((acc, t) => acc + (t.rrRatio || 0), 0) / monthTrades.length 
        : 0;
      return {
        month: format(parseISO(`${month}-01`), 'MMMM yyyy'),
        pnl,
        winRate,
        avgRR,
        count: monthTrades.length,
        wins: wins.length,
        losses: monthTrades.length - wins.length
      };
    });
}

export function groupTradesByMonthDetailed(trades: Trade[]) {
  const groups: Record<string, Trade[]> = {};
  trades.forEach(trade => {
    const month = trade.date.substring(0, 7);
    if (!groups[month]) groups[month] = [];
    groups[month].push(trade);
  });
  return Object.entries(groups)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, items]) => ({
      month: format(parseISO(`${month}-01`), 'MMMM yyyy'),
      items: items.sort((a, b) => b.date.localeCompare(a.date))
    }));
}

export function groupChallengesByMonth(challenges: Challenge[]) {
  const groups: Record<string, Challenge[]> = {};
  challenges.forEach(c => {
    const month = c.date.substring(0, 7);
    if (!groups[month]) groups[month] = [];
    groups[month].push(c);
  });
  return Object.entries(groups)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, items]) => ({
      month: format(parseISO(`${month}-01`), 'MMMM yyyy'),
      items,
      totalCost: items.reduce((acc, c) => acc + c.cost, 0)
    }));
}

export function groupPayoutsByMonth(payouts: Payout[]) {
  const groups: Record<string, Payout[]> = {};
  payouts.forEach(p => {
    const month = p.date.substring(0, 7);
    if (!groups[month]) groups[month] = [];
    groups[month].push(p);
  });
  return Object.entries(groups)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, items]) => ({
      month: format(parseISO(`${month}-01`), 'MMMM yyyy'),
      items,
      totalAmount: items.reduce((acc, p) => acc + p.amount, 0)
    }));
}

export interface ChartDataPoint {
  index: number;
  pnl: number;
  equity: number;
  date: string;
}

export function getEquityCurve(trades: Trade[]): ChartDataPoint[] {
  const sorted = [...trades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  let runningEquity = 0;
  
  return sorted.map((trade, i) => {
    runningEquity += trade.pnl;
    return {
      index: i + 1,
      pnl: trade.pnl,
      equity: runningEquity,
      date: trade.date
    };
  });
}

export interface WinRatePoint {
  period: string;
  winRate: number;
  trades: number;
}

export function getMonthlyWinRates(trades: Trade[]): WinRatePoint[] {
  const months: { [key: string]: Trade[] } = {};
  
  trades.forEach(trade => {
    const monthKey = format(new Date(trade.date), 'MMM yyyy');
    if (!months[monthKey]) months[monthKey] = [];
    months[monthKey].push(trade);
  });

  return Object.entries(months).map(([period, periodTrades]) => {
    const wins = periodTrades.filter(t => t.isWin).length;
    return {
      period,
      winRate: wins / periodTrades.length,
      trades: periodTrades.length
    };
  });
}
