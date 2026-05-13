/**
 * index.ts — Express Application Entry Point
 *
 * Sets up the Express server with:
 * - CORS (so the React frontend can call the backend)
 * - JSON body parsing
 * - Health check endpoint
 * - Escrow API routes
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import escrowRoutes from './escrow.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT ?? 3001;

// -------------------------------------------------------
// Middleware
// -------------------------------------------------------
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));

app.use(express.json());

// -------------------------------------------------------
// Routes
// -------------------------------------------------------

// Health check — useful for Docker / CI health checks
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    network: process.env.SUI_NETWORK,
    package: process.env.PACKAGE_ID,
    timestamp: new Date().toISOString(),
  });
});

// Mount escrow routes under /escrow prefix
app.use('/escrow', escrowRoutes);

// -------------------------------------------------------
// 404 handler
// -------------------------------------------------------
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// -------------------------------------------------------
// Start server
// -------------------------------------------------------
app.listen(PORT, () => {
  console.log(`\n🚀 Sui Escrow Backend running on http://localhost:${PORT}`);
  console.log(`📡 Connected to Sui ${process.env.SUI_NETWORK ?? 'testnet'}`);
  console.log(`📦 Package ID: ${process.env.PACKAGE_ID ?? '(not set)'}\n`);
});

export default app;
