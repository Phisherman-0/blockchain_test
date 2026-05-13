/**
 * escrow.routes.ts
 *
 * REST API routes for escrow operations.
 *
 * DESIGN PATTERN:
 * Routes are thin — they validate input, call the service layer,
 * and return typed JSON responses. No blockchain logic here.
 *
 * IMPORTANT NOTE ON SIGNING:
 * These endpoints return SERIALIZED UNSIGNED TRANSACTIONS (base64).
 * The frontend must:
 * 1. Receive the base64 transaction bytes
 * 2. Deserialize them in the dApp kit
 * 3. Have the user's wallet sign & submit
 *
 * This keeps private keys ONLY in the user's wallet — never on the server.
 */

import { Router, Request, Response } from 'express';
import {
  getEscrow,
  buildCreateEscrowTx,
  buildDepositTx,
  buildReleaseTx,
  buildCancelTx,
  getEscrowEvents,
} from './suiService';

const router = Router();

// -------------------------------------------------------
// POST /escrow/create
//
// Body: { recipient: string, description: string, sender: string }
// Returns: { txBytes: string } — base64 unsigned transaction
// -------------------------------------------------------
router.post('/create', async (req: Request, res: Response) => {
  try {
    const { recipient, description, sender } = req.body;

    if (!recipient || !description || !sender) {
      return res.status(400).json({
        error: 'Missing required fields: recipient, description, sender',
      });
    }

    const txBytes = await buildCreateEscrowTx(recipient, description, sender);

    return res.json({
      success: true,
      txBytes,
      message:
        'Sign and submit this transaction via your wallet to create the escrow',
    });
  } catch (error) {
    console.error('Error building create tx:', error);
    return res.status(500).json({ error: String(error) });
  }
});

// -------------------------------------------------------
// POST /escrow/deposit
//
// Body: { escrowId: string, amountSui: number, sender: string }
// Returns: { txBytes: string }
// -------------------------------------------------------
router.post('/deposit', async (req: Request, res: Response) => {
  try {
    const { escrowId, amountSui, sender } = req.body;

    if (!escrowId || !amountSui || !sender) {
      return res.status(400).json({
        error: 'Missing required fields: escrowId, amountSui, sender',
      });
    }

    if (amountSui <= 0) {
      return res.status(400).json({ error: 'amountSui must be positive' });
    }

    const txBytes = await buildDepositTx(escrowId, Number(amountSui), sender);

    return res.json({
      success: true,
      txBytes,
      amountMist: Math.floor(Number(amountSui) * 1_000_000_000),
    });
  } catch (error) {
    console.error('Error building deposit tx:', error);
    return res.status(500).json({ error: String(error) });
  }
});

// -------------------------------------------------------
// POST /escrow/release
//
// Body: { escrowId: string, sender: string }
// Returns: { txBytes: string }
// -------------------------------------------------------
router.post('/release', async (req: Request, res: Response) => {
  try {
    const { escrowId, sender } = req.body;

    if (!escrowId || !sender) {
      return res.status(400).json({
        error: 'Missing required fields: escrowId, sender',
      });
    }

    const txBytes = await buildReleaseTx(escrowId, sender);

    return res.json({
      success: true,
      txBytes,
      message: 'Sign and submit to release funds to recipient',
    });
  } catch (error) {
    console.error('Error building release tx:', error);
    return res.status(500).json({ error: String(error) });
  }
});

// -------------------------------------------------------
// POST /escrow/cancel
//
// Body: { escrowId: string, sender: string }
// Returns: { txBytes: string }
// -------------------------------------------------------
router.post('/cancel', async (req: Request, res: Response) => {
  try {
    const { escrowId, sender } = req.body;

    if (!escrowId || !sender) {
      return res.status(400).json({
        error: 'Missing required fields: escrowId, sender',
      });
    }

    const txBytes = await buildCancelTx(escrowId, sender);

    return res.json({ success: true, txBytes });
  } catch (error) {
    console.error('Error building cancel tx:', error);
    return res.status(500).json({ error: String(error) });
  }
});

// -------------------------------------------------------
// GET /escrow/:id
//
// Returns the current on-chain state of an escrow object.
// -------------------------------------------------------
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const escrow = await getEscrow(id);
    return res.json({ success: true, escrow });
  } catch (error) {
    console.error('Error fetching escrow:', error);
    return res.status(404).json({ error: String(error) });
  }
});

// -------------------------------------------------------
// GET /escrow/:id/events (bonus)
// -------------------------------------------------------
router.get('/:id/events', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const events = await getEscrowEvents(id);
    return res.json({ success: true, events });
  } catch (error) {
    console.error('Error fetching events:', error);
    return res.status(500).json({ error: String(error) });
  }
});

export default router;
