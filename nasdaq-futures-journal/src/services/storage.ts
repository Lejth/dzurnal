/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Trade, Challenge, Payout } from '../types';

const STORAGE_KEY = 'trading_journal_trades';

export const storageService = {
  getTrades: (): Trade[] => {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveTrade: (trade: Omit<Trade, 'id'>): Trade => {
    const trades = storageService.getTrades();
    const newTrade: Trade = {
      ...trade,
      id: crypto.randomUUID(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify([newTrade, ...trades]));
    return newTrade;
  },

  saveTrades: (newTrades: Omit<Trade, 'id'>[]): Trade[] => {
    const existing = storageService.getTrades();
    const prepared = newTrades.map(t => ({
      ...t,
      id: crypto.randomUUID(),
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...prepared, ...existing]));
    return prepared;
  },

  updateTrade: (updatedTrade: Trade): void => {
    const trades = storageService.getTrades();
    const newTrades = trades.map((t) => (t.id === updatedTrade.id ? updatedTrade : t));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newTrades));
  },

  deleteTrade: (id: string): void => {
    const trades = storageService.getTrades();
    const newTrades = trades.filter((t) => t.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newTrades));
  },

  clearAll: (): void => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('trading_challenges');
  },

  // Challenges
  getChallenges: (): Challenge[] => {
    const data = localStorage.getItem('trading_challenges');
    return data ? JSON.parse(data) : [];
  },

  saveChallenge: (challenge: Omit<Challenge, 'id'>): Challenge => {
    const challenges = storageService.getChallenges();
    const newChallenge = { ...challenge, id: crypto.randomUUID() };
    localStorage.setItem('trading_challenges', JSON.stringify([newChallenge, ...challenges]));
    return newChallenge;
  },

  deleteChallenge: (id: string): void => {
    const challenges = storageService.getChallenges();
    localStorage.setItem('trading_challenges', JSON.stringify(challenges.filter(c => c.id !== id)));
  },

  // Payouts
  getPayouts: (): Payout[] => {
    const data = localStorage.getItem('trading_payouts');
    return data ? JSON.parse(data) : [];
  },

  savePayout: (payout: Omit<Payout, 'id'>): Payout => {
    const payouts = storageService.getPayouts();
    const newPayout = { ...payout, id: crypto.randomUUID() };
    localStorage.setItem('trading_payouts', JSON.stringify([newPayout, ...payouts]));
    return newPayout;
  },

  deletePayout: (id: string): void => {
    const payouts = storageService.getPayouts();
    localStorage.setItem('trading_payouts', JSON.stringify(payouts.filter(p => p.id !== id)));
  },

  // Starting Capital
  getStartingCapital: (): number => {
    const data = localStorage.getItem('trading_starting_capital');
    return data ? parseFloat(data) : 50000;
  },

  setStartingCapital: (amount: number): void => {
    localStorage.setItem('trading_starting_capital', amount.toString());
  }
};
