// Placeholder for User routes
import express from 'express';
const router = express.Router();
router.get('/', (req, res) => res.json({ message: 'User routes shell' }));
export default router;
