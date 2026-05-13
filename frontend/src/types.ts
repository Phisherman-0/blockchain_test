/**
 * types.ts — Shared TypeScript types for the frontend
 */

export interface EscrowData {
  id: string;
  payer: string;
  recipient: string;
  amountMist: number;
  amountSui: number;
  status: EscrowStatus;
  description: string;
}

export enum EscrowStatus {
  PENDING   = 0,
  FUNDED    = 1,
  RELEASED  = 2,
  CANCELLED = 3,
}

export interface EscrowEvent {
  type: string;
  data: Record<string, unknown>;
  timestamp: string | null;
  txDigest: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface Toast {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'error' | 'info';
}
