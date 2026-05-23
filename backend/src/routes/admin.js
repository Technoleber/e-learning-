import express from 'express';
const router = express.Router();

router.get('/analytics', (req, res) => res.json({ message: 'Admin analytics endpoint' }));

export default router;
