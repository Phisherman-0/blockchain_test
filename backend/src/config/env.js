import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(process.cwd(), '.env') });

export const config = {
  port: process.env.PORT || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  sui: {
    network: process.env.SUI_NETWORK || 'testnet',
    packageId: process.env.PACKAGE_ID || '',
    moduleName: process.env.MODULE_NAME || 'escrow',
    rpcUrl: process.env.SUI_RPC_URL,
    adminPrivateKey: process.env.ADMIN_PRIVATE_KEY,
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'your-super-secret-key',
    expiresIn: '24h',
  },
  db: {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'block_test',
  }
};

export default config;
