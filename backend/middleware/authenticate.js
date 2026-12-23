const User = require('../models/User');
const { COOKIE_NAME, verifySession } = require('../utils/auth');

async function authenticate(request, response, next) {
  const token = request.cookies?.[COOKIE_NAME];
  if (!token) {
    return response.status(401).json({
      error: { code: 'UNAUTHENTICATED', message: 'Please log in to continue' },
    });
  }

  let payload;
  try {
    payload = verifySession(token);
  } catch (error) {
    if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
      return response.status(401).json({
        error: { code: 'UNAUTHENTICATED', message: 'Please log in to continue' },
      });
    }
    return next(error);
  }

  const user = await User.findById(payload.sub).select('_id name email role');
  if (!user) {
    return response.status(401).json({
      error: { code: 'UNAUTHENTICATED', message: 'Please log in to continue' },
    });
  }

  request.user = user;
  return next();
}

module.exports = authenticate;
