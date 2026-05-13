import express from 'express';
import transactionRoutes from './transaction.routes.js';
// Placeholders for other routes
// import authRoutes from './auth.routes.js';
// import userRoutes from './user.routes.js';
// import walletRoutes from './wallet.routes.js';
// import paymentRoutes from './payment.routes.js';
// import adminRoutes from './admin.routes.js';

const router = express.Router();

router.use('/transactions', transactionRoutes);
// router.use('/auth', authRoutes);
// router.use('/users', userRoutes);
// router.use('/wallets', walletRoutes);
// router.use('/payments', paymentRoutes);
// router.use('/admin', adminRoutes);

export default router;
