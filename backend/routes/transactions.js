const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { statements } = require('../db/database');

router.get('/', authenticate, (req, res) => {
  try {
    const transactions = statements.getTransactions.all(req.user.id);
    res.json(transactions);
  } catch (err) {
    console.error('Get transactions error:', err);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

router.post('/', authenticate, (req, res) => {
  try {
    const { date, description, amount, type, category, bucket } = req.body;

    if (!date || !description || !amount || amount <= 0 || !type || !category) {
      return res.status(400).json({ error: 'Date, description, amount, type, and category are required' });
    }

    const result = statements.createTransaction.run(
      req.user.id, date, description, amount, type, category, bucket || 'expense'
    );

    res.status(201).json({
      message: 'Transaction created',
      transaction: { id: result.lastInsertRowid, user_id: req.user.id, ...req.body }
    });
  } catch (err) {
    console.error('Create transaction error:', err);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});

router.delete('/:id', authenticate, (req, res) => {
  try {
    const result = statements.deleteTransaction.run(req.params.id, req.user.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json({ message: 'Transaction deleted' });
  } catch (err) {
    console.error('Delete transaction error:', err);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

router.delete('/', authenticate, (req, res) => {
  try {
    statements.clearTransactions.run(req.user.id);
    res.json({ message: 'All transactions cleared' });
  } catch (err) {
    console.error('Clear transactions error:', err);
    res.status(500).json({ error: 'Failed to clear transactions' });
  }
});

module.exports = router;
