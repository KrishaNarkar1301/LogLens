const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authenticate = require('../middleware/authenticate');
const { currentUser, login, logout, signup } = require('../controllers/authController');

const router = express.Router();
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/signup', authRateLimit, signup);
router.post('/login', authRateLimit, login);
router.post('/logout', logout);
router.get('/me', authenticate, currentUser);

module.exports = router;
