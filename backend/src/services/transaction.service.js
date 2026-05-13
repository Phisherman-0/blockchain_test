import { TransactionBlock } from '@mysten/sui.js/transactions';
import suiClient from '../config/blockchain.js';
import config from '../config/env.js';

const { packageId, moduleName } = config.sui;

export const buildCreateEscrowTx = async (recipient, description, sender) => {
  const tx = new TransactionBlock();
  tx.setSender(sender);

  tx.moveCall({
    target: `${packageId}::${moduleName}::create_escrow`,
    arguments: [
      tx.pure(recipient),
      tx.pure(Array.from(new TextEncoder().encode(description))),
    ],
  });

  const bytes = await tx.build({ client: suiClient });
  return Buffer.from(bytes).toString('base64');
};

export const buildDepositTx = async (escrowId, amountSui, sender) => {
  const tx = new TransactionBlock();
  tx.setSender(sender);

  const amountMist = BigInt(Math.floor(amountSui * 1_000_000_000));
  const [coin] = tx.splitCoins(tx.gas, [tx.pure(amountMist)]);

  tx.moveCall({
    target: `${packageId}::${moduleName}::deposit`,
    arguments: [tx.object(escrowId), coin],
  });

  const bytes = await tx.build({ client: suiClient });
  return Buffer.from(bytes).toString('base64');
};

export const buildReleaseTx = async (escrowId, sender) => {
  const tx = new TransactionBlock();
  tx.setSender(sender);

  tx.moveCall({
    target: `${packageId}::${moduleName}::release`,
    arguments: [tx.object(escrowId)],
  });

  const bytes = await tx.build({ client: suiClient });
  return Buffer.from(bytes).toString('base64');
};

export const buildCancelTx = async (escrowId, sender) => {
  const tx = new TransactionBlock();
  tx.setSender(sender);

  tx.moveCall({
    target: `${packageId}::${moduleName}::cancel`,
    arguments: [tx.object(escrowId)],
  });

  const bytes = await tx.build({ client: suiClient });
  return Buffer.from(bytes).toString('base64');
};

export default {
  buildCreateEscrowTx,
  buildDepositTx,
  buildReleaseTx,
  buildCancelTx,
};
