import app from './src/app.js';
import config from './src/config/env.js';
import { connectDB } from './src/config/db.js';

const PORT = config.port;

// Connect to MySQL
connectDB();

app.listen(PORT, () => {
  console.log(`\n🚀 Sui Escrow Backend running on http://localhost:${PORT}`);
  console.log(`📡 Connected to Sui ${config.sui.network}`);
  console.log(`📦 Package ID: ${config.sui.packageId || '(not set)'}`);
  console.log(`🔗 API Base URL: http://localhost:${PORT}/api/v1\n`);
});
