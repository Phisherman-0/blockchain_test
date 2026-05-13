/**
 * suiService.ts
 *
 * SERVICE LAYER — all Sui blockchain logic lives here.
 *
 * ARCHITECTURE PRINCIPLE:
 * The service layer is the only place in the backend that talks to Sui.
 * Routes call service methods, which return typed plain objects.
 * This makes testing easy and keeps the HTTP layer thin.
 *
 * KEY CONCEPTS DEMONSTRATED:
 * 1. Reading on-chain objects via suiClient.getObject()
 * 2. Building unsigned transactions (TransactionBlock)
 * 3. Querying on-chain events
 *
 * NOTE ON SIGNING:
 * In a production dApp, users sign transactions in their wallet (frontend).
 * The backend builds unsigned transactions and returns them to the frontend,
 * or the backend uses a relayer keypair for admin operations.
 * Here we demonstrate both patterns.
 */

import { TransactionBlock } from '@mysten/sui.js/transactions';
import { Ed25519Keypair } from '@mysten/sui.js/keypairs/ed25519';
import { fromB64 } from '@mysten/sui.js/utils';
import { suiClient, PACKAGE_ID, MODULE_NAME } from './suiClient';

// -------------------------------------------------------
// TYPE: EscrowData
// A typed representation of the on-chain Escrow object.
// Maps Move struct fields to TypeScript.
// -------------------------------------------------------
export interface EscrowData {
  id: string;
  payer: string;
  recipient: string;
  amountMist: number;   // Amount in MIST (1 SUI = 1_000_000_000 MIST)
  amountSui: number;    // Human-readable SUI amount
  status: EscrowStatus;
  description: string;
}

export enum EscrowStatus {
  PENDING = 0,
  FUNDED = 1,
  RELEASED = 2,
  CANCELLED = 3,
}

const STATUS_LABELS: Record<number, string> = {
  0: 'PENDING',
  1: 'FUNDED',
  2: 'RELEASED',
  3: 'CANCELLED',
};

// -------------------------------------------------------
// HELPER: getAdminKeypair()
// Loads the admin keypair from env for server-side signing.
// ONLY used for query-related operations in this demo.
// -------------------------------------------------------
function getAdminKeypair(): Ed25519Keypair {
  const privateKeyB64 = process.env.ADMIN_PRIVATE_KEY;
  if (!privateKeyB64) throw new Error('ADMIN_PRIVATE_KEY not set in .env');
  const privateKeyBytes = fromB64(privateKeyB64);
  // Ed25519 private key is 32 bytes; Sui exports 33 bytes (with flag)
  return Ed25519Keypair.fromSecretKey(
    privateKeyBytes.length === 33 ? privateKeyBytes.slice(1) : privateKeyBytes
  );
}

// -------------------------------------------------------
// SERVICE: getEscrow
//
// Fetches a single Escrow object from the blockchain by ID.
//
// HOW SUI OBJECT FETCHING WORKS:
// Every Sui object has a unique address (the object ID).
// suiClient.getObject() makes an RPC call to the full node,
// which returns the object's current state directly from storage.
// No database or indexer needed for simple object reads.
// -------------------------------------------------------
export async function getEscrow(escrowId: string): Promise<EscrowData> {
  const response = await suiClient.getObject({
    id: escrowId,
    options: {
      showContent: true,  // Include the parsed fields
      showType: true,
    },
  });

  if (!response.data || !response.data.content) {
    throw new Error(`Escrow object ${escrowId} not found`);
  }

  const content = response.data.content;
  if (content.dataType !== 'moveObject') {
    throw new Error(`Object ${escrowId} is not a Move object`);
  }

  // Parse the raw Move object fields into our typed interface
  const fields = content.fields as Record<string, unknown>;
  const amountFields = fields.amount as Record<string, unknown>;
  
  // balance.value is stored inside the Balance<SUI> struct
  const amountMist = Number((amountFields?.fields as Record<string, unknown>)?.value ?? 0);

  return {
    id: escrowId,
    payer: fields.payer as string,
    recipient: fields.recipient as string,
    amountMist,
    amountSui: amountMist / 1_000_000_000,
    status: Number(fields.status) as EscrowStatus,
    description: decodeURIComponent(
      Array.from(fields.description as number[])
        .map((b) => String.fromCharCode(b))
        .join('')
    ),
  };
}

// -------------------------------------------------------
// SERVICE: buildCreateEscrowTx
//
// Builds an UNSIGNED transaction block for creating an escrow.
//
// WHAT IS A TRANSACTION BLOCK?
// On Sui, a "Programmable Transaction Block" (PTB) is a batch
// of move calls, transfers, and splits that execute atomically.
// The frontend receives this serialized transaction,
// the user's wallet signs it, then it's submitted to the network.
//
// This function returns the serialized bytes so the frontend
// can deserialize, sign, and submit.
// -------------------------------------------------------
export async function buildCreateEscrowTx(
  recipient: string,
  description: string,
  senderAddress: string
): Promise<string> {
  const tx = new TransactionBlock();
  tx.setSender(senderAddress);

  // Call the Move entry function: escrow::escrow::create_escrow
  tx.moveCall({
    target: `${PACKAGE_ID}::${MODULE_NAME}::create_escrow`,
    arguments: [
      tx.pure(recipient),
      tx.pure(Array.from(new TextEncoder().encode(description))), // vector<u8>
    ],
  });

  // Build and serialize — returns base64 bytes
  const bytes = await tx.build({ client: suiClient });
  return Buffer.from(bytes).toString('base64');
}

// -------------------------------------------------------
// SERVICE: buildDepositTx
//
// Builds an unsigned transaction to deposit SUI into escrow.
//
// COIN HANDLING IN SUI:
// SUI tokens are stored as Coin<SUI> objects in the user's wallet.
// In a PTB, we use tx.splitCoins() to extract the exact amount
// from the user's primary coin, then pass it to the move call.
// The wallet automatically selects which Coin object to use.
// -------------------------------------------------------
export async function buildDepositTx(
  escrowId: string,
  amountSui: number,
  senderAddress: string
): Promise<string> {
  const tx = new TransactionBlock();
  tx.setSender(senderAddress);

  const amountMist = BigInt(Math.floor(amountSui * 1_000_000_000));

  // Split the required amount from the sender's gas coin
  // tx.gas refers to the coin used to pay gas — we split from it
  const [coin] = tx.splitCoins(tx.gas, [tx.pure(amountMist)]);

  tx.moveCall({
    target: `${PACKAGE_ID}::${MODULE_NAME}::deposit`,
    arguments: [
      tx.object(escrowId),  // &mut Escrow shared object
      coin,                  // The split Coin<SUI>
    ],
  });

  const bytes = await tx.build({ client: suiClient });
  return Buffer.from(bytes).toString('base64');
}

// -------------------------------------------------------
// SERVICE: buildReleaseTx
//
// Builds an unsigned transaction for the payer to release funds.
// -------------------------------------------------------
export async function buildReleaseTx(
  escrowId: string,
  senderAddress: string
): Promise<string> {
  const tx = new TransactionBlock();
  tx.setSender(senderAddress);

  tx.moveCall({
    target: `${PACKAGE_ID}::${MODULE_NAME}::release`,
    arguments: [tx.object(escrowId)],
  });

  const bytes = await tx.build({ client: suiClient });
  return Buffer.from(bytes).toString('base64');
}

// -------------------------------------------------------
// SERVICE: buildCancelTx
//
// Builds an unsigned transaction for the payer to cancel.
// -------------------------------------------------------
export async function buildCancelTx(
  escrowId: string,
  senderAddress: string
): Promise<string> {
  const tx = new TransactionBlock();
  tx.setSender(senderAddress);

  tx.moveCall({
    target: `${PACKAGE_ID}::${MODULE_NAME}::cancel`,
    arguments: [tx.object(escrowId)],
  });

  const bytes = await tx.build({ client: suiClient });
  return Buffer.from(bytes).toString('base64');
}

// -------------------------------------------------------
// SERVICE: getEscrowEvents
//
// Queries historical events emitted by the escrow contract.
//
// HOW SUI EVENTS WORK:
// Events are stored in the Sui indexer and queryable by:
// - Package ID
// - Module name
// - Event struct name
// They include the sender, timestamp, and event data fields.
// -------------------------------------------------------
export async function getEscrowEvents(escrowId?: string) {
  const events = await suiClient.queryEvents({
    query: {
      MoveModule: {
        package: PACKAGE_ID,
        module: MODULE_NAME,
      },
    },
    limit: 50,
    order: 'descending',
  });

  // Filter by escrow ID if provided
  const filtered = escrowId
    ? events.data.filter((e) => {
        const parsedJson = e.parsedJson as Record<string, unknown>;
        return parsedJson?.escrow_id === escrowId;
      })
    : events.data;

  return filtered.map((e) => ({
    type: e.type.split('::').pop(), // e.g. "FundsDeposited"
    data: e.parsedJson,
    timestamp: e.timestampMs,
    txDigest: e.id.txDigest,
  }));
}
