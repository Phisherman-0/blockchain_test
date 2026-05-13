import express from 'express';
import transactionController from '../controllers/transaction.controller.js';

const router = express.Router();

router.post('/create', transactionController.createEscrow);
router.post('/deposit', transactionController.depositFunds);
router.post('/release', transactionController.releaseFunds);
router.post('/cancel', transactionController.cancelEscrow);

export default router;
