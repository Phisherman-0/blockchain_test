import { Sequelize } from 'sequelize';
import config from './env.js';
import logger from './logger.js';

const sequelize = new Sequelize(
  config.db.database,
  config.db.user,
  config.db.password,
  {
    host: config.db.host,
    dialect: 'mysql',
    logging: (msg) => logger.info(msg),
  }
);

export const connectDB = async () => {
  try {
    await sequelize.authenticate();
    logger.info('MySQL Database connected successfully (XAMPP).');
  } catch (error) {
    logger.error('Unable to connect to the database:', error);
    // process.exit(1); // Optional: Stop app if DB connection fails
  }
};

export default sequelize;
