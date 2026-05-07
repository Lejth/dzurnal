/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Trade } from '../types';
import { getTradingSummary } from '../services/geminiService';
import { Sparkles, Loader2, RotateCcw } from 'lucide-react';
import { cn } from '../lib/utils';

interface SummaryAIProps {
  trades: Trade[];
}

export const SummaryAI: React.FC<SummaryAIProps> = ({ trades }) => {
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const result = await getTradingSummary(trades);
      setSummary(result);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border border-white/5 bg-[#111111] p-8 rounded-sm mt-12">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Sparkles size={16} className="text-emerald-400" />
          <h3 className="text-[10px] uppercase tracking-[0.4em] text-white/30 font-mono">Performance Synthesis</h3>
        </div>
        <button 
          onClick={handleGenerate}
          disabled={loading || trades.length === 0}
          className="flex items-center gap-2 font-mono text-[9px] uppercase border border-white/10 px-4 py-1.5 hover:bg-white/10 hover:text-white transition-all disabled:opacity-10 rounded-sm"
        >
          {loading ? (
            <Loader2 size={10} className="animate-spin" />
          ) : summary ? (
            <RotateCcw size={10} />
          ) : (
            <Sparkles size={10} />
          )}
          {loading ? 'Synthesizing...' : summary ? 'Re-Analyze Session' : 'Generate Summary'}
        </button>
      </div>

      <div className={cn(
        "font-serif text-lg leading-relaxed min-h-[120px] flex items-center justify-center italic",
        !summary && "opacity-20 text-center text-sm font-sans underline decoration-white/10 underline-offset-8"
      )}>
        {loading ? (
          <div className="animate-pulse font-sans text-xs uppercase tracking-[0.2em] opacity-40">Decrypting market footprints...</div>
        ) : summary ? (
          <div className="whitespace-pre-wrap w-full text-left text-white/80">{summary}</div>
        ) : (
          trades.length > 0 
            ? "Ready to condense execution patterns into actionable insights."
            : "Awaiting execution data to perform session analysis."
        )}
      </div>
    </div>
  );
};
