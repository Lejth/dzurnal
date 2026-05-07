/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Trade, Challenge, Payout } from './types';
import { storageService } from './services/storage';
import { DashboardView } from './components/DashboardView';
import { TradeList } from './components/TradeList';
import { TradeForm } from './components/TradeForm';
import { SummaryAI } from './components/SummaryAI';
import { calculateStats, groupTradesByMonth, groupChallengesByMonth, groupPayoutsByMonth, groupTradesByMonthDetailed } from './lib/stats';
import { LayoutDashboard, BookOpen, Plus, TrendingUp, BarChart2, Calendar, Target, ShieldCheck, X } from 'lucide-react';
import { cn } from './lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [startingCapital, setStartingCapital] = useState<number>(50000);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'journal' | 'analysis'>('dashboard');
  const [analysisSubTab, setAnalysisSubTab] = useState<'monthly' | 'challenges' | 'payouts'>('monthly');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isChallengeModalOpen, setIsChallengeModalOpen] = useState(false);
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [isCapitalModalOpen, setIsCapitalModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [editingTrade, setEditingTrade] = useState<Trade | undefined>(undefined);

  const stats = calculateStats(trades, challenges, payouts, startingCapital);
  const monthlyData = groupTradesByMonth(trades);
  const monthlyChallenges = groupChallengesByMonth(challenges);
  const monthlyPayouts = groupPayoutsByMonth(payouts);

  useEffect(() => {
    setTrades(storageService.getTrades());
    setChallenges(storageService.getChallenges());
    setPayouts(storageService.getPayouts());
    setStartingCapital(storageService.getStartingCapital());
  }, []);

  const handleSaveTrade = (tradeData: Omit<Trade, 'id'>) => {
    if (editingTrade) {
      const updated = { ...tradeData, id: editingTrade.id } as Trade;
      storageService.updateTrade(updated);
      setTrades(prev => prev.map(t => t.id === updated.id ? updated : t));
    } else {
      const saved = storageService.saveTrade(tradeData);
      setTrades(prev => [saved, ...prev]);
    }
    setIsFormOpen(false);
    setEditingTrade(undefined);
  };

  const handleCreateChallenge = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    storageService.saveChallenge({
      name: formData.get('name') as string,
      cost: parseFloat(formData.get('cost') as string),
      date: formData.get('date') as string,
      passed: false
    });
    setChallenges(storageService.getChallenges());
    setIsChallengeModalOpen(false);
  };

  const handleCreatePayout = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    storageService.savePayout({
      account: formData.get('account') as string,
      amount: Math.abs(parseFloat(formData.get('amount') as string)),
      date: formData.get('date') as string
    });
    setPayouts(storageService.getPayouts());
    setIsPayoutModalOpen(false);
  };

  const handleUpdateCapital = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const amount = parseFloat(formData.get('capital') as string);
    storageService.setStartingCapital(amount);
    setStartingCapital(amount);
    setIsCapitalModalOpen(false);
  };

  const handleExportNotion = async () => {
    setIsExporting(true);
    setExportStatus(null);
    try {
      const response = await fetch('/api/export-notion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trades, challenges, payouts })
      });
      const data = await response.json();
      if (data.success) {
        setExportStatus({ type: 'success', message: data.message });
        setTimeout(() => setExportStatus(null), 5000);
      } else {
        setExportStatus({ type: 'error', message: data.error });
      }
    } catch (error) {
      setExportStatus({ type: 'error', message: 'Connection terminal fault.' });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteTrade = (id: string) => {
    storageService.deleteTrade(id);
    setTrades(prev => prev.filter(t => t.id !== id));
  };

  const handleEditTrade = (trade: Trade) => {
    setEditingTrade(trade);
    setIsFormOpen(true);
  };

  const seedData = () => {
    const symbols = ['NQ', 'NQ', 'MNQ'];
    const now = new Date();
    const mockTrades: Omit<Trade, 'id'>[] = Array.from({ length: 15 }).map((_, i) => {
      const date = new Date();
      date.setDate(now.getDate() - (i * 2));
      const pnl = (Math.random() > 0.4 ? 1 : -1) * (Math.random() * 2000);
      const riskAmount = 500;
      const rrRatio = pnl / riskAmount;
      return {
        date: date.toISOString().split('T')[0],
        symbol: symbols[Math.floor(Math.random() * symbols.length)],
        type: Math.random() > 0.5 ? 'LONG' : 'SHORT' as 'LONG' | 'SHORT',
        quantity: 1,
        pnl,
        isWin: pnl > 0,
        notes: "Example historical data for performance review.",
        riskAmount,
        rrRatio,
        accountType: Math.random() > 0.3 ? 'EVAL' : 'FUNDED',
        outcome: pnl > 0 ? 'W' : pnl < 0 ? 'L' : 'BE'
      };
    });
    
    storageService.saveTrades(mockTrades);
    setTrades(storageService.getTrades());
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-gray-200 font-sans selection:bg-emerald-500/30 selection:text-white">
      {/* Header / Nav */}
      <header className="border-b border-white/10 bg-[#0A0A0A] sticky top-0 z-50 backdrop-blur-md bg-opacity-80">
        <div className="max-w-7xl mx-auto px-6 h-24 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="bg-emerald-500/10 text-emerald-500 p-3 rounded-sm border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
              <TrendingUp size={24} strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-[10px] uppercase tracking-[0.4em] text-white/40 mb-1 font-mono">Market Execution Terminal</h1>
              <div className="flex items-center gap-3">
                <span className="text-2xl font-light tracking-tight text-white italic">Journal</span>
                <span className="bg-emerald-500/10 text-emerald-500 text-[9px] font-bold px-2 py-0.5 rounded border border-emerald-500/20 tracking-widest uppercase">Active Session</span>
              </div>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-12 mr-8">
            <div className="text-right">
              <div className="text-xs uppercase tracking-widest text-white/30 font-mono mb-1">Session PnL</div>
              <div className={cn(
                "text-xl font-mono tracking-tighter",
                stats.sessionPnL >= 0 ? "text-emerald-400" : "text-rose-400"
              )}>
                {stats.sessionPnL >= 0 ? '+' : ''}{stats.sessionPnL.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-2 justify-end mb-1">
                <div className="text-xs uppercase tracking-widest text-white/30 font-mono">Total Equity</div>
                <button 
                  onClick={() => setIsCapitalModalOpen(true)}
                  className="text-[9px] font-mono text-emerald-500/60 hover:text-emerald-500 transition-colors uppercase tracking-widest"
                >
                  [Set Capital]
                </button>
              </div>
              <div className="text-xl font-mono tracking-tighter text-white">
                {stats.totalEquity.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
              </div>
            </div>
          </div>

          <button 
            onClick={() => setIsFormOpen(true)}
            className="bg-white text-[#141414] px-6 py-2.5 rounded-sm font-mono text-[10px] uppercase tracking-[0.3em] font-bold flex items-center gap-2 hover:bg-emerald-400 transition-all shadow-lg active:scale-95"
          >
            <Plus size={14} />
            New Entry
          </button>
        </div>

        {/* Sub-nav */}
        <div className="max-w-7xl mx-auto px-6 border-t border-white/5 h-12 flex items-center gap-8">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={cn(
              "h-full flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.3em] transition-all relative",
              activeTab === 'dashboard' ? "text-white" : "text-white/30 hover:text-white/60"
            )}
          >
            <LayoutDashboard size={12} />
            Performance
            {activeTab === 'dashboard' && <motion.div layoutId="nav-pill" className="absolute -bottom-[1px] left-0 right-0 h-[1.5px] bg-white" />}
          </button>
          <button 
            onClick={() => setActiveTab('journal')}
            className={cn(
              "h-full flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.3em] transition-all relative",
              activeTab === 'journal' ? "text-white" : "text-white/30 hover:text-white/60"
            )}
          >
            <BookOpen size={12} />
            Logbook
            {activeTab === 'journal' && <motion.div layoutId="nav-pill" className="absolute -bottom-[1px] left-0 right-0 h-[1.5px] bg-white" />}
          </button>
          <button 
            onClick={() => setActiveTab('analysis')}
            className={cn(
              "h-full flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.3em] transition-all relative",
              activeTab === 'analysis' ? "text-white" : "text-white/30 hover:text-white/60"
            )}
          >
            <Calendar size={12} />
            Session Analysis
            {activeTab === 'analysis' && <motion.div layoutId="nav-pill" className="absolute -bottom-[1px] left-0 right-0 h-[1.5px] bg-white" />}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' ? (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              {trades.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-40 border border-white/5 bg-[#111111]/50 rounded-sm">
                  <BarChart2 size={32} className="text-white/10 mb-6" />
                  <p className="font-mono text-[10px] uppercase tracking-[0.4em] opacity-20 mb-8">System Awaiting Execution Input</p>
                  <button 
                    onClick={seedData}
                    className="border border-white/10 px-8 py-3 font-mono text-[10px] uppercase tracking-[0.2em] hover:bg-white hover:text-black transition-all rounded-sm"
                  >
                    Load Historical Data
                  </button>
                </div>
              ) : (
                <>
                  <DashboardView trades={trades} challenges={challenges} />
                  <SummaryAI trades={trades} />
                </>
              )}
            </motion.div>
          ) : activeTab === 'journal' ? (
            <motion.div 
              key="journal"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-8"
            >
              <div className="flex justify-between items-end border-b border-white/5 pb-4">
                <div>
                  <h2 className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/30 mb-1">Primary Log</h2>
                  <p className="text-white text-xl font-light italic">Execution History</p>
                </div>
                <div className="font-mono text-[10px] text-white/20 tracking-widest">{trades.length} SESSIONS ACTIVE</div>
              </div>
              <TradeList groupedTrades={groupTradesByMonthDetailed(trades)} onDelete={handleDeleteTrade} onEdit={handleEditTrade} />
            </motion.div>
          ) : (
            <motion.div 
              key="analysis"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-12"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-white/5 pb-6">
                <div className="flex items-center gap-8">
                  {[
                    { id: 'monthly', label: 'Monthly Report', icon: <Calendar size={12} /> },
                    { id: 'challenges', label: 'Challenge Log', icon: <Target size={12} /> },
                    { id: 'payouts', label: 'Payout History', icon: <TrendingUp size={12} /> }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setAnalysisSubTab(tab.id as any)}
                      className={cn(
                        "flex items-center gap-2 font-mono text-[9px] uppercase tracking-widest px-2 py-2 transition-colors relative",
                        analysisSubTab === tab.id ? "text-white" : "text-white/30 hover:text-white/60"
                      )}
                    >
                      {tab.icon}
                      {tab.label}
                      {analysisSubTab === tab.id && <motion.div layoutId="analysis-pill" className="absolute bottom-0 left-0 right-0 h-[1px] bg-emerald-500" />}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-4">
                  {exportStatus && (
                    <motion.div 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={cn(
                        "text-[9px] font-mono uppercase tracking-widest px-3 py-1 rounded-sm border",
                        exportStatus.type === 'success' ? "border-emerald-500/20 text-emerald-400 bg-emerald-500/5" : "border-rose-500/20 text-rose-400 bg-rose-500/5"
                      )}
                    >
                      {exportStatus.message}
                    </motion.div>
                  )}
                  <button 
                    onClick={handleExportNotion}
                    disabled={isExporting}
                    className={cn(
                      "flex items-center gap-2 font-mono text-[9px] uppercase tracking-widest px-6 py-2 rounded-sm border transition-all",
                      isExporting 
                        ? "border-white/5 text-white/20 cursor-wait" 
                        : "border-white/10 text-white/40 hover:text-white hover:border-white/20 hover:bg-white/5"
                    )}
                  >
                    <div className={cn("w-1.5 h-1.5 rounded-full bg-emerald-500", isExporting && "animate-pulse")} />
                    {isExporting ? "Synchronizing..." : "Extract to Notion"}
                  </button>
                </div>
              </div>

              {analysisSubTab === 'monthly' && (
                <div className="space-y-8">
                  <div className="border-b border-white/5 pb-4">
                    <h2 className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/30 mb-1">Timeline Breakpoint</h2>
                    <p className="text-white text-xl font-light italic">Performance Metrics</p>
                  </div>
                  <div className="space-y-4">
                    {monthlyData.map(data => (
                      <div key={data.month} className="bg-[#111111] border border-white/5 p-6 rounded-sm flex items-center justify-between group hover:border-white/10 transition-colors">
                        <div>
                          <p className="font-mono text-[10px] text-white/40 uppercase tracking-[0.2em] mb-1 font-bold">{data.month}</p>
                          <p className="text-lg text-white font-light">{data.count} Execution Events</p>
                        </div>
                        <div className="flex gap-12 text-right">
                          <div>
                            <p className="font-mono text-[9px] text-white/20 uppercase tracking-widest mb-1">Avg RR</p>
                            <p className="text-white font-mono font-bold">{data.avgRR.toFixed(2)}R</p>
                          </div>
                          <div>
                            <p className="font-mono text-[9px] text-white/20 uppercase tracking-widest mb-1">Winrate</p>
                            <p className="text-white font-mono">{data.winRate.toFixed(1)}%</p>
                          </div>
                          <div>
                            <p className="font-mono text-[9px] text-white/20 uppercase tracking-widest mb-1">Net Flow</p>
                            <p className={cn("font-mono", data.pnl >= 0 ? "text-emerald-400" : "text-rose-400")}>
                              {data.pnl >= 0 ? '+' : ''}{data.pnl.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analysisSubTab === 'challenges' && (
                <div className="space-y-8">
                  <div className="flex justify-between items-end border-b border-white/5 pb-4">
                    <div>
                      <h2 className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/30 mb-1">Capital Acquisition</h2>
                      <div className="flex items-center gap-4">
                        <p className="text-white text-xl font-light italic">Challenge Log</p>
                        <span className="text-rose-400 font-mono text-sm">
                          Total Spent: -{stats.totalChallengeCost.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                        </span>
                      </div>
                    </div>
                    <button 
                      onClick={() => setIsChallengeModalOpen(true)}
                      className="text-[9px] font-mono uppercase tracking-widest text-emerald-500 border border-emerald-500/20 px-4 py-1.5 rounded-sm hover:bg-emerald-500/10 transition-colors"
                    >
                      Record Purchase
                    </button>
                  </div>
                  <div className="space-y-12">
                    {monthlyChallenges.length === 0 ? (
                      <div className="py-20 text-center border border-white/5 bg-[#111111]/30 rounded-sm">
                        <Target size={24} className="mx-auto mb-4 text-white/10" />
                        <p className="font-mono text-[9px] uppercase tracking-widest text-white/20">No challenges recorded</p>
                      </div>
                    ) : (
                      monthlyChallenges.map(group => (
                        <div key={group.month} className="space-y-4">
                          <div className="flex justify-between items-center px-1">
                            <h3 className="font-mono text-[10px] uppercase tracking-widest text-white/40 font-bold">{group.month}</h3>
                            <span className="text-rose-400/60 font-mono text-[10px]">-{group.totalCost.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}</span>
                          </div>
                          <div className="space-y-2">
                            {group.items.map(challenge => (
                              <div key={challenge.id} className="bg-[#111111] border border-white/5 p-6 rounded-sm flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/20">
                                    <ShieldCheck size={18} />
                                  </div>
                                  <div>
                                    <p className="text-white font-light">{challenge.name}</p>
                                    <p className="font-mono text-[9px] text-white/20 uppercase tracking-widest">{challenge.date}</p>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="font-mono text-[9px] text-white/20 uppercase tracking-widest mb-1">Cost Override</p>
                                  <p className="text-rose-400 font-mono">-{challenge.cost.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {analysisSubTab === 'payouts' && (
                <div className="space-y-8">
                  <div className="flex justify-between items-end border-b border-white/5 pb-4">
                    <div>
                      <h2 className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/30 mb-1">Financial Settlement</h2>
                      <div className="flex items-center gap-4">
                        <p className="text-white text-xl font-light italic">Payout Log</p>
                        <span className="text-emerald-400 font-mono text-sm">
                          Total Realized: +{stats.totalPayouts.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                        </span>
                      </div>
                    </div>
                    <button 
                      onClick={() => setIsPayoutModalOpen(true)}
                      className="text-[9px] font-mono uppercase tracking-widest text-emerald-500 border border-emerald-500/20 px-4 py-1.5 rounded-sm hover:bg-emerald-500/10 transition-colors"
                    >
                      Record Payout
                    </button>
                  </div>
                  <div className="space-y-12">
                    {monthlyPayouts.length === 0 ? (
                      <div className="py-20 text-center border border-white/5 bg-[#111111]/30 rounded-sm">
                        <TrendingUp size={24} className="mx-auto mb-4 text-white/10" />
                        <p className="font-mono text-[9px] uppercase tracking-widest text-white/20">No payouts recorded</p>
                      </div>
                    ) : (
                      monthlyPayouts.map(group => (
                        <div key={group.month} className="space-y-4">
                          <div className="flex justify-between items-center px-1">
                            <h3 className="font-mono text-[10px] uppercase tracking-widest text-white/40 font-bold">{group.month}</h3>
                            <span className="text-emerald-400/60 font-mono text-[10px]">+{group.totalAmount.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}</span>
                          </div>
                          <div className="space-y-2">
                            {group.items.map(payout => (
                              <div key={payout.id} className="bg-[#111111] border border-white/5 p-6 rounded-sm flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                                    <TrendingUp size={18} />
                                  </div>
                                  <div>
                                    <p className="text-white font-light">{payout.account} Withdrawal</p>
                                    <p className="font-mono text-[9px] text-white/20 uppercase tracking-widest">{payout.date}</p>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="font-mono text-[9px] text-white/20 uppercase tracking-widest mb-1">Net Realized</p>
                                  <p className="text-emerald-400 font-mono font-bold">+{payout.amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Form Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.98, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.98, opacity: 0, y: 10 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full"
            >
              <TradeForm 
                onSave={handleSaveTrade} 
                onCancel={() => setIsFormOpen(false)} 
                initialData={editingTrade}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Challenge Modal */}
      <AnimatePresence>
        {isChallengeModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 text-white">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsChallengeModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.98, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.98, opacity: 0, y: 10 }}
              className="relative z-10 w-full max-w-md bg-[#111111] border border-white/10 p-8 rounded-sm"
            >
              <div className="flex justify-between items-center mb-8 border-b border-white/5 pb-4">
                <div>
                  <h2 className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40 mb-1">Entry Terminal</h2>
                  <p className="text-white text-lg font-light italic">Challenge Purchase</p>
                </div>
                <button onClick={() => setIsChallengeModalOpen(false)} className="text-white/20 hover:text-white"><X size={18} /></button>
              </div>

              <form onSubmit={handleCreateChallenge} className="space-y-6">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1 font-mono">Date</label>
                  <input name="date" type="date" required className="w-full bg-white/5 border border-white/5 rounded-sm p-3 font-mono text-sm focus:outline-none focus:border-emerald-500/50" defaultValue={new Date().toISOString().split('T')[0]} />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1 font-mono">Challenge Name</label>
                  <input name="name" type="text" placeholder="Apex 50k / Topstep 150k" required className="w-full bg-white/5 border border-white/5 rounded-sm p-3 font-mono text-sm focus:outline-none focus:border-emerald-500/50" />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1 font-mono">Cost ($)</label>
                  <input name="cost" type="number" placeholder="150" required className="w-full bg-white/5 border border-white/5 rounded-sm p-3 font-mono text-sm focus:outline-none focus:border-emerald-500/50" />
                </div>
                <button type="submit" className="w-full bg-white text-[#141414] py-4 rounded-sm font-mono text-xs uppercase tracking-[0.3em] font-bold hover:bg-emerald-400 transition-all">Record Asset</button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Payout Modal */}
      <AnimatePresence>
        {isPayoutModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 text-white">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsPayoutModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.98, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.98, opacity: 0, y: 10 }}
              className="relative z-10 w-full max-w-md bg-[#111111] border border-white/10 p-8 rounded-sm"
            >
              <div className="flex justify-between items-center mb-8 border-b border-white/5 pb-4">
                <div>
                  <h2 className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40 mb-1">Entry Terminal</h2>
                  <p className="text-white text-lg font-light italic">Payout Record</p>
                </div>
                <button onClick={() => setIsPayoutModalOpen(false)} className="text-white/20 hover:text-white"><X size={18} /></button>
              </div>

              <form onSubmit={handleCreatePayout} className="space-y-6">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1 font-mono">Settlement Date</label>
                  <input name="date" type="date" required className="w-full bg-white/5 border border-white/5 rounded-sm p-3 font-mono text-sm focus:outline-none focus:border-emerald-500/50" defaultValue={new Date().toISOString().split('T')[0]} />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1 font-mono">Account Source</label>
                  <input name="account" type="text" placeholder="Topstep / Apex / MyFunded" required className="w-full bg-white/5 border border-white/5 rounded-sm p-3 font-mono text-sm focus:outline-none focus:border-emerald-500/50" />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1 font-mono">Amount ($)</label>
                  <input name="amount" type="number" placeholder="2500" required className="w-full bg-white/5 border border-white/5 rounded-sm p-3 font-mono text-sm focus:outline-none focus:border-emerald-500/50 text-emerald-400 font-bold" />
                </div>
                <button type="submit" className="w-full bg-white text-[#141414] py-4 rounded-sm font-mono text-xs uppercase tracking-[0.3em] font-bold hover:bg-emerald-400 transition-all">Settle Funds</button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Starting Capital Modal */}
      <AnimatePresence>
        {isCapitalModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 text-white">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCapitalModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.98, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.98, opacity: 0, y: 10 }}
              className="relative z-10 w-full max-w-md bg-[#111111] border border-white/10 p-8 rounded-sm"
            >
              <div className="flex justify-between items-center mb-8 border-b border-white/5 pb-4">
                <div>
                  <h2 className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40 mb-1">Parameter System</h2>
                  <p className="text-white text-lg font-light italic">Base Capital Adjustment</p>
                </div>
                <button onClick={() => setIsCapitalModalOpen(false)} className="text-white/20 hover:text-white"><X size={18} /></button>
              </div>

              <form onSubmit={handleUpdateCapital} className="space-y-6">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1 font-mono">Starting Capital ($)</label>
                  <input name="capital" type="number" step="0.01" defaultValue={startingCapital} required className="w-full bg-white/5 border border-white/5 rounded-sm p-3 font-mono text-sm focus:outline-none focus:border-emerald-500/50" />
                  <p className="text-[9px] text-white/20 font-mono mt-2 italic">This value represents your initial account balance before any recorded executions or fees.</p>
                </div>
                <button type="submit" className="w-full bg-white text-[#141414] py-4 rounded-sm font-mono text-xs uppercase tracking-[0.3em] font-bold hover:bg-emerald-400 transition-all">Update Parameter</button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="mt-24 border-t border-white/5 py-12">
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center opacity-20 font-mono text-[9px] uppercase tracking-[0.4em]">
          <div className="flex gap-12">
            <span>SYSTEM TIME: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} EST</span>
            <span>FEED: CQB DIRECT EDGE</span>
          </div>
          <div className="flex gap-12">
            <span>KEY: RSA-4096 LOCAL</span>
            <span>SECURE TERMINAL V2.4.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
