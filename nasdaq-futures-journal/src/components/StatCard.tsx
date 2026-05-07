/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { cn } from '../lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  subValue?: string;
  trend?: 'up' | 'down' | 'neutral';
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ 
  label, 
  value, 
  subValue, 
  trend, 
  className 
}) => {
  const isPercent = typeof value === 'string' && value.includes('%');
  const percentValue = isPercent ? parseFloat(value) : null;

  return (
    <div className={cn(
      "p-5 bg-[#141414] border border-white/5 rounded-sm flex flex-col transition-all duration-300 hover:border-white/20",
      className
    )}>
      <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2 font-mono">
        {label}
      </p>
      <div className={cn(
        "text-2xl font-light italic tracking-tight",
        trend === 'up' ? "text-emerald-400" : trend === 'down' ? "text-rose-400" : "text-white"
      )}>
        {value}
      </div>
      
      {isPercent && percentValue !== null && (
        <div className="w-full bg-white/5 h-1 mt-3 overflow-hidden rounded-full">
          <div 
            className={cn(
              "h-full transition-all duration-1000",
              percentValue > 50 ? "bg-emerald-400" : "bg-white/40"
            )} 
            style={{ width: `${percentValue}%` }}
          />
        </div>
      )}

      {subValue && !isPercent && (
        <p className="text-[10px] mt-2 text-white/30 font-mono tracking-wider">
          {subValue}
        </p>
      )}
    </div>
  );
};
