import { suiClient } from '../config/blockchain.js';
import config from '../config/env.js';

const { packageId, moduleName } = config.sui;

export const getObjectState = async (objectId) => {
  const response = await suiClient.getObject({
    id: objectId,
    options: {
      showContent: true,
      showType: true,
    },
  });

  if (!response.data || !response.data.content) {
    throw new Error(`Object ${objectId} not found`);
  }

  return response.data.content;
};

export const queryModuleEvents = async (limit = 50) => {
  return await suiClient.queryEvents({
    query: {
      MoveModule: {
        package: packageId,
        module: moduleName,
      },
    },
    limit,
    order: 'descending',
  });
};

export default {
  getObjectState,
  queryModuleEvents,
};
