import { SuiClient, getFullnodeUrl } from '@mysten/sui.js/client';
import config from './env.js';

const network = config.sui.network;
const rpcUrl = config.sui.rpcUrl || getFullnodeUrl(network);

export const suiClient = new SuiClient({ url: rpcUrl });

export default suiClient;
