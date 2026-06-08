const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { statements } = require('../db/database');

router.get('/', authenticate, (req, res) => {
  try {
    const goals = statements.getGoals.all(req.user.id);
    res.json(goals);
  } catch (err) {
    console.error('Get goals error:', err);
    res.status(500).json({ error: 'Failed to fetch goals' });
  }
});

router.post('/', authenticate, (req, res) => {
  try {
    const { name, target, current, monthly } = req.body;

    if (!name || !target || target <= 0) {
      return res.status(400).json({ error: 'Name and valid target amount are required' });
    }

    const remaining = target - (current || 0);
    const months = monthly > 0 ? Math.ceil(remaining / monthly) : 0;

    const result = statements.createGoal.run(
      req.user.id, name, target, current || 0, monthly || 0, months
    );

    res.status(201).json({
      message: 'Goal created',
      goal: { id: result.lastInsertRowid, user_id: req.user.id, name, target, current: current || 0, monthly: monthly || 0, months }
    });
  } catch (err) {
    console.error('Create goal error:', err);
    res.status(500).json({ error: 'Failed to create goal' });
  }
});

router.delete('/:id', authenticate, (req, res) => {
  try {
    const result = statements.deleteGoal.run(req.params.id, req.user.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Goal not found' });
    }
    res.json({ message: 'Goal deleted' });
  } catch (err) {
    console.error('Delete goal error:', err);
    res.status(500).json({ error: 'Failed to delete goal' });
  }
});

module.exports = router;
