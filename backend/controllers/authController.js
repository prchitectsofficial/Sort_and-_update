const db = require('../db');

/**
 * POST /api/auth/login
 * Checks admin table for matching email + password.
 * On success: stores user in session.
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Query admin table (using parameterised query — no SQL injection)
    const [rows] = await db.query(
      'SELECT * FROM admin WHERE emailid = ? AND password = ? LIMIT 1',
      [email.trim(), password]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = rows[0];

    // Regenerate session to prevent session fixation
    req.session.regenerate((err) => {
      if (err) {
        console.error('Session regenerate error:', err);
        return res.status(500).json({ error: 'Session error' });
      }

      req.session.user = {
        id:             user.id,
        emailid:        user.emailid,
        currency:       user.currency,
        name:           user.name || user.emailid,
      };

      res.json({
        success: true,
        user: {
          emailid:  user.emailid,
          currency: user.currency,
          name:     user.name || user.emailid,
        },
      });
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
};

/**
 * POST /api/auth/logout
 * Destroys session.
 */
const logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Could not log out' });
    }
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
};

/**
 * GET /api/auth/check
 * Returns current session user (used by frontend to check auth state on load).
 */
const checkAuth = (req, res) => {
  if (req.session && req.session.user) {
    return res.json({ authenticated: true, user: req.session.user });
  }
  res.json({ authenticated: false });
};

module.exports = { login, logout, checkAuth };
