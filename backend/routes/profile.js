const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { statements } = require('../db/database');

router.get('/', authenticate, (req, res) => {
  try {
    const profile = statements.getProfile.get(req.user.id);
    if (!profile) {
      statements.createProfile.run(req.user.id, 0, 0, 0, 30, 'moderate', '502020');
      return res.json({ income: 0, savings: 0, debt: 0, age: 30, risk_tolerance: 'moderate', allocation_strategy: '502020' });
    }
    res.json(profile);
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.put('/', authenticate, (req, res) => {
  try {
    const { income, savings, debt, age, risk_tolerance, allocation_strategy } = req.body;

    const profile = statements.getProfile.get(req.user.id);
    if (!profile) {
      statements.createProfile.run(
        req.user.id,
        income || 0,
        savings || 0,
        debt || 0,
        age || 30,
        risk_tolerance || 'moderate',
        allocation_strategy || '502020'
      );
    } else {
      statements.updateProfile.run(
        income ?? profile.income,
        savings ?? profile.savings,
        debt ?? profile.debt,
        age ?? profile.age,
        risk_tolerance ?? profile.risk_tolerance,
        allocation_strategy ?? profile.allocation_strategy,
        req.user.id
      );
    }

    res.json({ message: 'Profile updated', profile: statements.getProfile.get(req.user.id) });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.delete('/reset', authenticate, (req, res) => {
  try {
    statements.clearTransactions.run(req.user.id);
    statements.clearGoals.run(req.user.id);
    statements.updateProfile.run(0, 0, 0, 30, 'moderate', '502020', req.user.id);
    res.json({ message: 'All data reset successfully' });
  } catch (err) {
    console.error('Reset error:', err);
    res.status(500).json({ error: 'Failed to reset data' });
  }
});

module.exports = router;
