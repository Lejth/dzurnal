import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import { Client } from "@notionhq/client";

const NOTION_TOKEN = process.env.NOTION_TOKEN || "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";
const RAW_DATABASE_ID = (process.env.NOTION_DATABASE_ID || "357b5540b2e780ecbb77c531b42ea7aa").trim();

// Extraction: Handle full URLs, paths, and normalize to 32-char hex
const NOTION_DATABASE_ID = (() => {
  let id = RAW_DATABASE_ID.split('?')[0];
  id = id.split('/').pop() || id;
  id = id.replace(/-/g, '');
  // Notion IDs are 32-char UUIDs (without dashes)
  if (id.length > 32) {
    id = id.slice(-32);
  }
  return id.toLowerCase();
})();

const notion = new Client({ auth: NOTION_TOKEN });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Route for Notion Export
  app.post("/api/export-notion", async (req, res) => {
    try {
      const { trades, challenges, payouts } = req.body;
      
      console.log('Synchronizing with Notion database ID:', NOTION_DATABASE_ID);

      // Get database schema to avoid validation errors
      let database: any;
      try {
        console.log('Retrieving Notion database metadata for ID:', NOTION_DATABASE_ID);
        database = await notion.databases.retrieve({ database_id: NOTION_DATABASE_ID });
      } catch (err: any) {
        console.error('Notion API Retrieval Error:', err.body || err);
        // Special handling for the most common error: integration not invited
        if (err.code === 'object_not_found') {
          throw new Error(`Database not found (404). In Notion, open the Database -> Click '...' -> 'Connections' -> 'Add connection' -> Select your integration.`);
        }
        const detail = err.body ? (typeof err.body === 'string' ? JSON.parse(err.body).message : err.body.message) : err.message;
        throw new Error(`Notion access failed: ${detail}`);
      }

      // Check for partial or incorrect object type
      if (database.object === 'page') {
        throw new Error("The ID provided belongs to a Notion Page, but a Database is required. If your database is inside a page, click 'Open as full page' and copy that ID.");
      }

      const dbProperties = database.properties;
      
      // If properties are missing, it's almost always a permission issue
      if (!dbProperties || Object.keys(dbProperties).length === 0) {
        console.error('RESTRICTED NOTION OBJECT:', JSON.stringify(database, null, 2));
        throw new Error("Database metadata (columns) is inaccessible. This is a Notion permission issue. FIX: 1. Go to your Notion Database. 2. Click the '...' menu in the top right. 3. Select 'Connections' (or 'Connect to'). 4. Search for and select your integration. If it's already there, remove and re-add it.");
      }

      // Discover the Title property (Mandatory)
      // Notion requires exactly one 'title' property per database
      const titlePropName = Object.keys(dbProperties).find(key => dbProperties[key].type === 'title');
      
      if (!titlePropName) {
        throw new Error("Target database has no 'Title' property. Please ensure your database has a primary name column.");
      }

      const propList = Object.values(dbProperties) as any[];

      // Fuzzy matching for properties to be more user-friendly
      const findProp = (names: string[], type: string) => 
        propList.find(p => names.includes(p.name.toLowerCase().trim()) && p.type === type);

      const dateProp = findProp(['date', 'trade date', 'executed at', 'time', 'when'], 'date');
      const pnlProp = findProp(['pnl', 'profit', 'amount', 'net pnl', 'return', 'gain', 'money'], 'number');
      const outcomeProp = findProp(['outcome', 'result', 'status', 'w/l', 'win/loss'], 'select');
      const categoryProp = findProp(['category', 'tags', 'source', 'label'], 'select');
      const typeProp = findProp(['type', 'side', 'direction', 'instrument', 'asset'], 'select');

      console.log('Database Schema Mapping Success:', { 
        title: titlePropName,
        date: dateProp?.name, 
        pnl: pnlProp?.name, 
        outcome: outcomeProp?.name, 
        category: categoryProp?.name, 
        type: typeProp?.name 
      });

      // 1. Export Trades
      for (const trade of trades) {
        const props: any = {
          [titlePropName]: {
            title: [{ text: { content: `[TRADE] ${trade.symbol}` } }]
          }
        };

        if (dateProp) props[dateProp.name] = { date: { start: trade.date } };
        if (pnlProp) props[pnlProp.name] = { number: trade.pnl };
        if (outcomeProp) {
          const outcomeValue = trade.outcome || (trade.pnl >= 0 ? 'W' : 'L');
          props[outcomeProp.name] = { select: { name: outcomeValue } };
        }
        if (categoryProp) props[categoryProp.name] = { select: { name: 'Execution' } };
        if (typeProp) props[typeProp.name] = { select: { name: trade.type } };

        await notion.pages.create({
          parent: { database_id: NOTION_DATABASE_ID },
          properties: props
        });
      }

      // 2. Export Challenges
      for (const challenge of challenges) {
        const props: any = {
          [titlePropName]: {
            title: [{ text: { content: `[CHALLENGE] ${challenge.name}` } }]
          }
        };

        if (dateProp) props[dateProp.name] = { date: { start: challenge.date } };
        if (pnlProp) props[pnlProp.name] = { number: -Math.abs(challenge.cost) };
        if (categoryProp) props[categoryProp.name] = { select: { name: 'Expense/Fee' } };

        await notion.pages.create({
          parent: { database_id: NOTION_DATABASE_ID },
          properties: props
        });
      }

      // 3. Export Payouts
      for (const payout of payouts) {
        const props: any = {
          [titlePropName]: {
            title: [{ text: { content: `[PAYOUT] ${payout.account}` } }]
          }
        };

        if (dateProp) props[dateProp.name] = { date: { start: payout.date } };
        if (pnlProp) props[pnlProp.name] = { number: Math.abs(payout.amount) };
        if (categoryProp) props[categoryProp.name] = { select: { name: 'Income/Payout' } };

        await notion.pages.create({
          parent: { database_id: NOTION_DATABASE_ID },
          properties: props
        });
      }

      res.json({ 
        success: true, 
        message: `Successfully synchronized ${trades.length + challenges.length + payouts.length} entries.` 
      });
    } catch (error: any) {
      console.error("Internal Notion Error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
