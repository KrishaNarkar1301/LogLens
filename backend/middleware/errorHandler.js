function errorHandler(error, _request, response, _next) {
  if (response.headersSent) {
    return;
  }

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    response.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: error.message },
    });
    return;
  }

  console.error(error);
  response.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
  });
}

module.exports = errorHandler;
