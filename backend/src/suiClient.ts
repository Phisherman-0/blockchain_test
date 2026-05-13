/**
 * suiClient.ts
 *
 * Initializes a singleton Sui RPC client using the @mysten/sui.js SDK.
 *
 * WHY SINGLETON?
 * The SuiClient maintains an HTTP connection pool to the RPC node.
 * Creating multiple instances wastes resources — one shared instance is enough.
 *
 * SuiClient is the main gateway for:
 * - Reading objects from the blockchain
 * - Submitting signed transactions
 * - Querying events
 */

import { SuiClient, getFullnodeUrl } from '@mysten/sui.js/client';
import dotenv from 'dotenv';

dotenv.config();

// Determine the network from env, defaulting to testnet
type Network = 'mainnet' | 'testnet' | 'devnet' | 'localnet';
const network = (process.env.SUI_NETWORK ?? 'testnet') as Network;

// getFullnodeUrl() returns the official Mysten Labs RPC endpoints.
// You can override with SUI_RPC_URL for custom nodes.
const rpcUrl = process.env.SUI_RPC_URL ?? getFullnodeUrl(network);

export const suiClient = new SuiClient({ url: rpcUrl });

export const PACKAGE_ID = process.env.PACKAGE_ID ?? '';
export const MODULE_NAME = process.env.MODULE_NAME ?? 'escrow';
