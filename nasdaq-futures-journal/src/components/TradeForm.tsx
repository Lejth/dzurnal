/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Trade } from '../types';
import { cn } from '../lib/utils';
import { X, Save } from 'lucide-react';

interface TradeFormProps {
  onSave: (trade: Omit<Trade, 'id'>) => void;
  onCancel: () => void;
  initialData?: Trade;
}

export const TradeForm: React.FC<TradeFormProps> = ({ onSave, onCancel, initialData }) => {
  const [formData, setFormData] = useState<Omit<Trade, 'id'>>(
    initialData || {
      date: new Date().toISOString().split('T')[0],
      symbol: 'NQ',
      type: 'LONG',
      quantity: 1,
      pnl: 0,
      isWin: false,
      notes: '',
      riskAmount: 100,
      accountType: 'EVAL',
      outcome: 'W',
      rrRatio: 0,
    }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pnl = formData.pnl;
    const rrRatio = formData.riskAmount > 0 ? pnl / formData.riskAmount : 0;
    
    let outcome = formData.outcome;
    if (Math.abs(pnl) < 10) outcome = 'BE';
    else if (pnl > 0) outcome = 'W';
    else outcome = 'L';

    onSave({ ...formData, pnl, isWin: pnl > 0, rrRatio, outcome });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const val = type === 'number' ? parseFloat(value) : value;
    
    setFormData(prev => {
      const updated = { ...prev, [name]: val };
      if (name === 'pnl' && typeof val === 'number') {
        if (val > 0) updated.outcome = 'W';
        else if (val < 0) updated.outcome = 'L';
        else updated.outcome = 'BE';
      }
      return updated;
    });
  };

  return (
    <div className="p-8 bg-[#111111] border border-white/10 w-full max-w-xl mx-auto rounded-sm shadow-2xl">
      <div className="flex justify-between items-center mb-8 border-b border-white/5 pb-4">
        <div>
          <h2 className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40 mb-1">Execution Entry</h2>
          <p className="text-white text-lg font-light italic">Market Parameter Input</p>
        </div>
        <button onClick={onCancel} className="text-white/20 hover:text-white transition-colors"><X size={18} /></button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-8 font-mono">
          <div className="space-y-1">
            <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1">Date</label>
            <input 
              type="date" 
              name="date"
              value={formData.date}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/5 rounded-sm p-3 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1">Account Type</label>
            <select 
              name="accountType"
              value={formData.accountType}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/5 rounded-sm p-3 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors appearance-none"
            >
              <option value="EVAL">EVALUATION</option>
              <option value="FUNDED">FUNDED ACCOUNT</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 font-mono">
          <div className="space-y-1">
            <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1">Symbol</label>
            <input 
              type="text" 
              name="symbol"
              value={formData.symbol}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/5 rounded-sm p-3 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
              placeholder="NQ"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1">Risk Amount ($)</label>
            <input 
              type="number" 
              name="riskAmount"
              value={formData.riskAmount}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/5 rounded-sm p-3 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors text-rose-400 font-bold"
              required
              step="1"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 font-mono">
          <div className="space-y-1">
            <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1">Side</label>
            <select 
              name="type"
              value={formData.type}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/5 rounded-sm p-3 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors appearance-none"
            >
              <option value="LONG">LONG (BUY)</option>
              <option value="SHORT">SHORT (SELL)</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1">Reward / PnL ($)</label>
            <input 
              type="number" 
              name="pnl"
              value={formData.pnl}
              onChange={handleChange}
              className={cn(
                "w-full bg-white/5 border border-white/5 rounded-sm p-3 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors font-bold",
                formData.pnl > 0 ? "text-emerald-400" : formData.pnl < 0 ? "text-rose-400" : "text-white/60"
              )}
              required
              step="0.01"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 font-mono">
          <div className="space-y-1">
            <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1">Trade Outcome</label>
            <div className="flex gap-2">
              {(['W', 'L', 'BE'] as const).map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setFormData(p => {
                    let newPnl = p.pnl;
                    if (o === 'L' && p.pnl > 0) newPnl = -p.pnl;
                    if (o === 'W' && p.pnl < 0) newPnl = Math.abs(p.pnl);
                    if (o === 'BE') newPnl = 0;
                    return { ...p, outcome: o, pnl: newPnl };
                  })}
                  className={cn(
                    "flex-1 p-3 border border-white/5 font-bold text-xs transition-all",
                    formData.outcome === o ? "bg-white text-black" : "bg-white/5 text-white/40 hover:text-white"
                  )}
                >
                  {o === 'W' ? 'WIN' : o === 'L' ? 'LOSS' : 'B/E'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 font-mono">
          <div className="space-y-1">
            <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1">Live RR Calculation</label>
            <div className="w-full bg-white/5 border border-white/5 rounded-sm p-3 text-sm flex items-center justify-between opacity-80">
              <span className="text-white/40">Computed Ratio:</span>
              <span className={cn(
                "font-bold font-mono",
                formData.pnl > 0 ? "text-emerald-400" : formData.pnl < 0 ? "text-rose-400" : "text-white"
              )}>
                {(formData.riskAmount > 0 ? formData.pnl / formData.riskAmount : 0).toFixed(2)} R
              </span>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1">Contracts</label>
            <input 
              type="number" 
              name="quantity"
              value={formData.quantity}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/5 rounded-sm p-3 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
              required
              step="1"
            />
          </div>
        </div>

        <div className="font-mono">
          <label className="text-[9px] uppercase tracking-widest text-white/30 block ml-1 mb-1">Psychological Notes</label>
          <textarea 
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            className="w-full bg-white/5 border border-white/5 rounded-sm p-3 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors h-32 resize-none"
            placeholder="Document state of mind, conviction, or edge variance..."
          />
        </div>

        <button 
          type="submit"
          className="w-full bg-white text-[#141414] py-4 rounded-sm font-mono text-xs uppercase tracking-[0.3em] font-bold flex items-center justify-center gap-2 hover:bg-emerald-400 transition-all shadow-lg active:scale-[0.98]"
        >
          <Save size={14} />
          Record Execution
        </button>
      </form>
    </div>
  );
};
