require('dotenv').config();

const app = require('./app');
const connectDatabase = require('./config/database');
const { getJwtSecret } = require('./utils/auth');

const port = Number(process.env.PORT) || 5000;

async function startServer() {
  getJwtSecret();
  await connectDatabase();

  const server = app.listen(port, () => {
    console.log(`LogLens API listening on port ${port}`);
  });

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Failed to start LogLens API:', error);
    process.exitCode = 1;
  });
}

module.exports = { startServer };
