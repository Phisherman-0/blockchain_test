/**
 * useEscrow.ts — Custom hook for escrow blockchain operations
 *
 * HOW FRONTEND TRIGGERS BLOCKCHAIN TRANSACTIONS:
 * ================================================
 * 1. Component calls a hook function (e.g. createEscrow())
 * 2. Hook calls the backend API to BUILD an unsigned transaction
 * 3. Backend returns base64-encoded TransactionBlock bytes
 * 4. Hook calls signAndExecuteTransactionBlock() from dapp-kit
 * 5. dapp-kit sends the tx to the user's wallet (Sui Wallet extension)
 * 6. User APPROVES in the wallet popup
 * 7. Wallet signs with the user's private key and submits to Sui network
 * 8. Hook receives the transaction digest (hash) on success
 *
 * This pattern keeps private keys ONLY in the user's wallet.
 * The backend never sees or handles private keys.
 *
 * HOW STATE IS READ FROM CHAIN:
 * ==============================
 * useQuery() from TanStack Query + our fetchEscrow() API call
 * fetches the object state from the Sui full node RPC.
 * We poll every 5 seconds to stay fresh after transactions.
 */

import { useCallback, useState } from 'react';
import { useSignAndExecuteTransactionBlock, useCurrentAccount } from '@mysten/dapp-kit';
import { TransactionBlock } from '@mysten/sui.js/transactions';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  buildCreateTx,
  buildDepositTx,
  buildReleaseTx,
  buildCancelTx,
  fetchEscrow,
  fetchEscrowEvents,
} from '../api';
import { EscrowData, EscrowEvent } from '../types';

// -------------------------------------------------------
// HOOK: useEscrowActions
//
// Provides functions for each escrow operation.
// Each function: builds tx → signs via wallet → returns digest.
// -------------------------------------------------------
export function useEscrowActions(onSuccess?: (msg: string, digest: string) => void) {
  const account = useCurrentAccount();
  const queryClient = useQueryClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransactionBlock();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Helper: deserialize base64 tx bytes and sign+execute
  const executeFromBytes = useCallback(
    async (txBytesBase64: string): Promise<string> => {
      // Reconstruct the TransactionBlock from the server-built bytes
      const txBytes = Uint8Array.from(atob(txBytesBase64), (c) => c.charCodeAt(0));
      const tx = TransactionBlock.from(txBytes);

      // signAndExecuteTransactionBlock:
      // - Opens the wallet popup for user approval
      // - Wallet signs and submits to Sui network
      // - Returns the transaction digest (unique hash)
      const result = await signAndExecute(
        { transactionBlock: tx },
        { onSuccess: () => {} }
      );

      return result.digest;
    },
    [signAndExecute]
  );

  // -------------------------------------------------------
  // createEscrow: Create a new escrow between payer and recipient
  // -------------------------------------------------------
  const createEscrow = useCallback(
    async (recipient: string, description: string): Promise<string | null> => {
      if (!account) return null;
      setIsLoading(true);
      setError(null);
      try {
        const txBytes = await buildCreateTx({
          recipient,
          description,
          sender: account.address,
        });
        const digest = await executeFromBytes(txBytes);
        onSuccess?.('Escrow created successfully!', digest);
        return digest;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [account, executeFromBytes, onSuccess]
  );

  // -------------------------------------------------------
  // deposit: Lock SUI into an existing escrow
  // -------------------------------------------------------
  const deposit = useCallback(
    async (escrowId: string, amountSui: number): Promise<string | null> => {
      if (!account) return null;
      setIsLoading(true);
      setError(null);
      try {
        const txBytes = await buildDepositTx({
          escrowId,
          amountSui,
          sender: account.address,
        });
        const digest = await executeFromBytes(txBytes);
        // Invalidate the escrow cache so UI refetches fresh state
        queryClient.invalidateQueries({ queryKey: ['escrow', escrowId] });
        onSuccess?.(`Deposited ${amountSui} SUI!`, digest);
        return digest;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [account, executeFromBytes, queryClient, onSuccess]
  );

  // -------------------------------------------------------
  // release: Payer approves — sends funds to recipient
  // -------------------------------------------------------
  const release = useCallback(
    async (escrowId: string): Promise<string | null> => {
      if (!account) return null;
      setIsLoading(true);
      setError(null);
      try {
        const txBytes = await buildReleaseTx({
          escrowId,
          sender: account.address,
        });
        const digest = await executeFromBytes(txBytes);
        queryClient.invalidateQueries({ queryKey: ['escrow', escrowId] });
        onSuccess?.('Funds released to recipient!', digest);
        return digest;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [account, executeFromBytes, queryClient, onSuccess]
  );

  // -------------------------------------------------------
  // cancel: Payer cancels — refunds their own wallet
  // -------------------------------------------------------
  const cancel = useCallback(
    async (escrowId: string): Promise<string | null> => {
      if (!account) return null;
      setIsLoading(true);
      setError(null);
      try {
        const txBytes = await buildCancelTx({
          escrowId,
          sender: account.address,
        });
        const digest = await executeFromBytes(txBytes);
        queryClient.invalidateQueries({ queryKey: ['escrow', escrowId] });
        onSuccess?.('Escrow cancelled. Funds refunded.', digest);
        return digest;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [account, executeFromBytes, queryClient, onSuccess]
  );

  return { createEscrow, deposit, release, cancel, isLoading, error };
}

// -------------------------------------------------------
// HOOK: useEscrowData
//
// Fetches and auto-refreshes the on-chain state of an escrow.
// Uses TanStack Query for caching and background refetch.
// -------------------------------------------------------
export function useEscrowData(escrowId: string | null) {
  return useQuery<EscrowData>({
    queryKey: ['escrow', escrowId],
    queryFn: () => fetchEscrow(escrowId!),
    enabled: !!escrowId,
    refetchInterval: 8000, // Poll every 8s to stay current
    staleTime: 4000,
  });
}

// -------------------------------------------------------
// HOOK: useEscrowEvents
// -------------------------------------------------------
export function useEscrowEvents(escrowId: string | null) {
  return useQuery<EscrowEvent[]>({
    queryKey: ['escrow-events', escrowId],
    queryFn: () => fetchEscrowEvents(escrowId!),
    enabled: !!escrowId,
    refetchInterval: 10000,
  });
}
