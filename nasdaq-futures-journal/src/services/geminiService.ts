/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { Trade } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getTradingSummary(trades: Trade[]): Promise<string> {
  if (trades.length === 0) return "No trades to analyze yet.";

  const summarizedTrades = trades.map(t => ({
    date: t.date,
    type: t.type,
    pnl: t.pnl,
    notes: t.notes || "",
    isWin: t.isWin
  })).slice(0, 20); // Only analyze recent 20 for context

  const prompt = `
    You are a professional Nasdaq Futures trading coach. 
    Analyze the following recent trading data and provide a concise, actionable summary of performance.
    Look for patterns, potential risks, and areas for improvement.
    
    Trades:
    ${JSON.stringify(summarizedTrades, null, 2)}
    
    Structure your response with:
    1. Overall Performance Review
    2. Key Observations (patterns, emotional signs in notes)
    3. Actionable Advice for the next trading session.
    
    Keep it professional, encouraging, and sharp.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });

    return response.text || "Could not generate summary.";
  } catch (error) {
    console.error("AI Error:", error);
    return "The AI assistant is currently unavailable. Please try again later.";
  }
}
