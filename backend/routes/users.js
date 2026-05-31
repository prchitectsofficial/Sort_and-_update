const express         = require('express');
const router          = express.Router();
const { requireAuth } = require('../middleware/auth');
const db              = require('../db');

// GET /api/users/active
// Returns active staff users for the "Added By" dropdown
router.get('/active', requireAuth, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT email FROM users WHERE user_type NOT LIKE '%-past%' ORDER BY email"
    );
    res.json({ users: rows });
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

module.exports = router;
