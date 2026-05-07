/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Trade, Challenge } from '../types';
import { calculateStats, getEquityCurve, getMonthlyWinRates } from '../lib/stats';
import { StatCard } from './StatCard';
import { formatCurrency, formatPercent, cn } from '../lib/utils';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';

interface DashboardViewProps {
  trades: Trade[];
  challenges?: Challenge[];
}

export const DashboardView: React.FC<DashboardViewProps> = ({ trades, challenges = [] }) => {
  const stats = calculateStats(trades, challenges);
  const equityData = getEquityCurve(trades);
  const monthlyData = getMonthlyWinRates(trades);

  return (
    <div className="space-y-12">
      {/* Primary Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          label="Total Execution PnL" 
          value={formatCurrency(stats.totalPnL)}
          subValue={`${stats.totalTrades} Closed Trades`}
          trend={stats.totalPnL >= 0 ? 'up' : 'down'}
        />
        <StatCard 
          label="Win Rate (All Time)" 
          value={formatPercent(stats.winRate)}
          subValue="Cumulative Efficiency"
        />
        <StatCard 
          label="Profit Factor" 
          value={stats.profitFactor.toFixed(2)}
          subValue="Risk Adjusted Return"
        />
        <StatCard 
          label="Avg Risk Reward" 
          value={`${stats.avgRR.toFixed(2)}R`}
          subValue="Execution Efficacy"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-12 gap-8">
        {/* Equity Curve */}
        <div className="col-span-12 lg:col-span-8 bg-[#111111] border border-white/5 rounded-sm p-6">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/30 mb-8">Capital Growth Trajectory</h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={equityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
                <XAxis 
                  dataKey="index" 
                  hide 
                />
                <YAxis 
                  fontFamily="JetBrains Mono, monospace" 
                  fontSize={10} 
                  stroke="#ffffff40"
                  tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#141414',
                    fontFamily: 'JetBrains Mono, monospace', 
                    fontSize: '10px',
                    borderRadius: '0',
                    border: '1px solid #ffffff10',
                    color: '#fff'
                  }}
                  itemStyle={{ color: '#fff' }}
                  formatter={(value: number) => [formatCurrency(value), 'Equity']}
                />
                <Line 
                  type="monotone" 
                  dataKey="equity" 
                  stroke="#10b981" 
                  strokeWidth={1.5} 
                  dot={false}
                  activeDot={{ r: 4, fill: '#10b981', stroke: '#fff', strokeWidth: 1 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Efficiency Breakdown */}
        <div className="col-span-12 lg:col-span-4 bg-[#111111] border border-white/5 rounded-sm p-6">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/30 mb-8">Monthly Alpha Distribution</h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" horizontal={false} />
                <XAxis 
                  type="number"
                  hide
                  domain={[0, 1]}
                />
                <YAxis 
                  dataKey="period" 
                  type="category"
                  fontFamily="JetBrains Mono, monospace" 
                  fontSize={10}
                  stroke="#ffffff40"
                  width={60}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#141414',
                    fontFamily: 'JetBrains Mono, monospace', 
                    fontSize: '10px',
                    borderRadius: '0',
                    border: '1px solid #ffffff10',
                    color: '#fff'
                  }}
                  cursor={{ fill: '#ffffff05' }}
                  formatter={(value: number) => [formatPercent(value), 'Accuracy']}
                />
                <Bar dataKey="winRate" radius={[0, 2, 2, 0]} barSize={20}>
                  {monthlyData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.winRate >= 0.5 ? '#10b981' : '#4b5563'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Micro Metrics Table-like View */}
      <div className="bg-[#111111] border border-white/5 rounded-sm overflow-hidden">
        <div className="grid grid-cols-4 p-4 border-b border-white/5 text-[10px] uppercase tracking-widest text-white/40">
          <div>Loss Metric</div>
          <div>Avg Deviation</div>
          <div>Efficiency</div>
          <div>Peak Variance</div>
        </div>
        <div className="divide-y divide-white/5">
          {[
            { label: 'Losing Trade Avg', value: formatCurrency(stats.avgLoss), color: 'text-rose-400' },
            { label: 'Largest Drawdown', value: formatCurrency(stats.largestLoss), color: 'text-rose-400' },
            { label: 'Avg Trade PnL', value: formatCurrency(stats.totalPnL / (stats.totalTrades || 1)) },
            { label: 'Max Win Record', value: formatCurrency(stats.largestWin), color: 'text-emerald-400' }
          ].map((m) => (
            <div key={m.label} className="grid grid-cols-4 p-4 text-xs font-mono">
              <div className="text-white/60">{m.label}</div>
              <div className={cn("font-bold", m.color)}>{m.value}</div>
              <div className="text-white/20">-- Stable</div>
              <div className="text-white/20">0.02%</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
