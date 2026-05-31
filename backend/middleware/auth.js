/**
 * Auth Middleware — DISABLED
 * Login removed. All routes are freely accessible.
 */
const requireAuth = (req, res, next) => next();

module.exports = { requireAuth };
