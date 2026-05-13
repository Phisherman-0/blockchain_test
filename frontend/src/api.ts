/**
 * api.ts — REST API Client
 *
 * Thin wrapper around fetch() that talks to the Express backend.
 *
 * WHY A SEPARATE API LAYER?
 * Keeps components clean — they call typed functions, not raw fetch().
 * Easy to swap the backend URL or add auth headers in one place.
 *
 * IMPORTANT: These functions return UNSIGNED transaction bytes.
 * The component receives them, then passes to the dapp-kit signing hook.
 */

import { API_BASE } from './constants';
import { EscrowData, EscrowEvent } from './types';

// Helper: wraps fetch with error handling
async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const json = await res.json();

  if (!res.ok || !json.success) {
    throw new Error(json.error ?? `HTTP ${res.status}`);
  }

  return json as T;
}

// -------------------------------------------------------
// API: buildCreateTx
// Returns base64-encoded unsigned transaction bytes
// -------------------------------------------------------
export async function buildCreateTx(params: {
  recipient: string;
  description: string;
  sender: string;
}): Promise<string> {
  const res = await apiFetch<{ success: boolean; txBytes: string }>(
    '/create',
    { method: 'POST', body: JSON.stringify(params) }
  );
  return res.txBytes;
}

// -------------------------------------------------------
// API: buildDepositTx
// -------------------------------------------------------
export async function buildDepositTx(params: {
  escrowId: string;
  amountSui: number;
  sender: string;
}): Promise<string> {
  const res = await apiFetch<{ success: boolean; txBytes: string }>(
    '/deposit',
    { method: 'POST', body: JSON.stringify(params) }
  );
  return res.txBytes;
}

// -------------------------------------------------------
// API: buildReleaseTx
// -------------------------------------------------------
export async function buildReleaseTx(params: {
  escrowId: string;
  sender: string;
}): Promise<string> {
  const res = await apiFetch<{ success: boolean; txBytes: string }>(
    '/release',
    { method: 'POST', body: JSON.stringify(params) }
  );
  return res.txBytes;
}

// -------------------------------------------------------
// API: buildCancelTx
// -------------------------------------------------------
export async function buildCancelTx(params: {
  escrowId: string;
  sender: string;
}): Promise<string> {
  const res = await apiFetch<{ success: boolean; txBytes: string }>(
    '/cancel',
    { method: 'POST', body: JSON.stringify(params) }
  );
  return res.txBytes;
}

// -------------------------------------------------------
// API: fetchEscrow — reads current on-chain state
// -------------------------------------------------------
export async function fetchEscrow(escrowId: string): Promise<EscrowData> {
  const res = await apiFetch<{ success: boolean; escrow: EscrowData }>(
    `/${escrowId}`
  );
  return res.escrow;
}

// -------------------------------------------------------
// API: fetchEscrowEvents
// -------------------------------------------------------
export async function fetchEscrowEvents(
  escrowId: string
): Promise<EscrowEvent[]> {
  const res = await apiFetch<{ success: boolean; events: EscrowEvent[] }>(
    `/${escrowId}/events`
  );
  return res.events;
}
