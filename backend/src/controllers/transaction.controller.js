import transactionService from '../services/transaction.service.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const createEscrow = async (req, res) => {
  try {
    const { recipient, description, sender } = req.body;
    if (!recipient || !description || !sender) {
      return sendError(res, 'Missing required fields', 400);
    }

    const txBytes = await transactionService.buildCreateEscrowTx(recipient, description, sender);
    return sendSuccess(res, { txBytes }, 'Create escrow transaction built');
  } catch (error) {
    return sendError(res, error);
  }
};

export const depositFunds = async (req, res) => {
  try {
    const { escrowId, amountSui, sender } = req.body;
    if (!escrowId || !amountSui || !sender) {
      return sendError(res, 'Missing required fields', 400);
    }

    const txBytes = await transactionService.buildDepositTx(escrowId, amountSui, sender);
    return sendSuccess(res, { txBytes }, 'Deposit transaction built');
  } catch (error) {
    return sendError(res, error);
  }
};

export const releaseFunds = async (req, res) => {
  try {
    const { escrowId, sender } = req.body;
    const txBytes = await transactionService.buildReleaseTx(escrowId, sender);
    return sendSuccess(res, { txBytes }, 'Release transaction built');
  } catch (error) {
    return sendError(res, error);
  }
};

export const cancelEscrow = async (req, res) => {
  try {
    const { escrowId, sender } = req.body;
    const txBytes = await transactionService.buildCancelTx(escrowId, sender);
    return sendSuccess(res, { txBytes }, 'Cancel transaction built');
  } catch (error) {
    return sendError(res, error);
  }
};

export default {
  createEscrow,
  depositFunds,
  releaseFunds,
  cancelEscrow,
};
