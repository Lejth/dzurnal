/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Trade } from '../types';
import { cn, formatCurrency } from '../lib/utils';
import { Trash2, Edit2 } from 'lucide-react';

interface TradeListProps {
  groupedTrades: { month: string; items: Trade[] }[];
  onDelete: (id: string) => void;
  onEdit: (trade: Trade) => void;
}

export const TradeList: React.FC<TradeListProps> = ({ groupedTrades, onDelete, onEdit }) => {
  const totalTrades = groupedTrades.reduce((acc, g) => acc + g.items.length, 0);

  return (
    <div className="w-full space-y-12">
      {totalTrades === 0 ? (
        <div className="w-full border border-white/5 bg-[#111111] rounded-sm p-20 text-center font-mono text-xs opacity-20 italic">
          JOURNAL EMPTY // NO EXECUTIONS RECORDED
        </div>
      ) : (
        groupedTrades.map((group) => (
          <div key={group.month} className="space-y-4">
            <div className="flex items-center gap-4 px-2">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40 font-bold">{group.month}</h3>
              <div className="h-[1px] flex-1 bg-white/5" />
              <span className="font-mono text-[9px] text-white/20 uppercase tracking-widest">{group.items.length} Trades</span>
            </div>
            
            <div className="w-full overflow-x-auto border border-white/5 bg-[#111111] rounded-sm">
              <div className="min-w-[800px]">
                {/* Table Header */}
                <div className="grid grid-cols-[110px_60px_70px_80px_70px_60px_60px_100px_1fr_80px] border-b border-white/5 bg-[#141414]">
                  {['Date', 'Score', 'Side', 'Acc', 'Sym', 'Qty', 'R:R', 'PnL', 'Notes', 'X'].map((header) => (
                    <div key={header} className="p-4 font-mono text-[9px] uppercase tracking-widest text-white/40">
                      {header}
                    </div>
                  ))}
                </div>

                {/* Table Body */}
                <div className="divide-y divide-white/5">
                  {group.items.map((trade) => (
                    <div 
                      key={trade.id} 
                      className="grid grid-cols-[110px_60px_70px_80px_70px_60px_60px_100px_1fr_80px] hover:bg-white/[0.02] transition-colors group items-center"
                    >
                      <div className="p-4 font-mono text-[10px] text-white/40">{new Date(trade.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div>
                      <div className="p-4">
                        <span className={cn(
                          "px-2 py-0.5 rounded-[2px] font-mono text-[10px] font-bold",
                          trade.outcome === 'W' ? 'bg-emerald-500/10 text-emerald-500' : 
                          trade.outcome === 'L' ? 'bg-rose-500/10 text-rose-500' : 
                          'bg-white/10 text-white/60'
                        )}>
                          {trade.outcome || (trade.pnl > 0 ? 'W' : trade.pnl < 0 ? 'L' : 'BE')}
                        </span>
                      </div>
                      <div className={cn(
                        "p-4 font-mono text-[10px] font-bold",
                        trade.type === 'LONG' ? 'text-blue-400/80' : 'text-orange-400/80'
                      )}>
                        {trade.type}
                      </div>
                      <div className="p-4 font-mono text-[9px] text-white/30 uppercase tracking-tighter">
                        {trade.accountType || 'EVAL'}
                      </div>
                      <div className="p-4 font-mono text-[10px] text-white/40 uppercase font-bold tracking-tight">
                        {trade.symbol}
                      </div>
                      <div className="p-4 font-mono text-[10px] text-white/40">{trade.quantity}</div>
                      <div className="p-4 font-mono text-[10px] text-white/60">
                        {trade.rrRatio?.toFixed(1) || '0.0'}
                      </div>
                      <div className={cn(
                        "p-4 font-mono text-[10px] font-bold",
                        trade.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      )}>
                        {formatCurrency(trade.pnl)}
                      </div>
                      <div className="p-4 font-mono text-[10px] truncate opacity-30 group-hover:opacity-60 transition-opacity italic">
                        {trade.notes || '---'}
                      </div>
                      <div className="p-4 flex items-center justify-end gap-2 pr-6">
                        <button 
                          onClick={() => onEdit(trade)}
                          className="p-2 text-white/20 hover:text-white transition-all hover:bg-white/5 rounded-sm"
                          title="Edit entry"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => onDelete(trade.id)}
                          className="p-2 text-white/20 hover:text-rose-400 transition-all hover:bg-rose-500/10 rounded-sm"
                          title="Delete entry"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};
