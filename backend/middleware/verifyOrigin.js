function verifyOrigin(request, response, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    return next();
  }

  const isAuthenticationRoute = request.originalUrl.startsWith('/api/auth/');
  const hasSessionCookie = Boolean(request.cookies?.loglens_session);
  if (!isAuthenticationRoute && !hasSessionCookie && !request.get('origin')) {
    return next();
  }

  const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';
  const requestOrigin = request.get('origin');
  if (requestOrigin !== allowedOrigin) {
    return response.status(403).json({
      error: { code: 'INVALID_ORIGIN', message: 'Request origin is not allowed' },
    });
  }
  return next();
}

module.exports = verifyOrigin;
