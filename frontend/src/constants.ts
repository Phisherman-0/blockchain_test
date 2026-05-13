/**
 * constants.ts
 *
 * Central place for contract addresses and network config.
 * Update PACKAGE_ID after deploying your Move contract.
 */

// Update this after running: sui move publish --network testnet
export const PACKAGE_ID = import.meta.env.VITE_PACKAGE_ID ?? '0x0';
export const MODULE_NAME = 'escrow';

// Full entry-function targets
export const TARGETS = {
  CREATE:  `${PACKAGE_ID}::${MODULE_NAME}::create_escrow`,
  DEPOSIT: `${PACKAGE_ID}::${MODULE_NAME}::deposit`,
  RELEASE: `${PACKAGE_ID}::${MODULE_NAME}::release`,
  CANCEL:  `${PACKAGE_ID}::${MODULE_NAME}::cancel`,
} as const;

// Backend REST API base URL (proxied via Vite in dev)
export const API_BASE = import.meta.env.VITE_API_URL ?? '/escrow';

// Sui MIST per SUI
export const MIST_PER_SUI = 1_000_000_000n;

export const STATUS_LABELS: Record<number, string> = {
  0: 'PENDING',
  1: 'FUNDED',
  2: 'RELEASED',
  3: 'CANCELLED',
};

export const STATUS_CLASSES: Record<number, string> = {
  0: 'badge-pending',
  1: 'badge-funded',
  2: 'badge-released',
  3: 'badge-cancelled',
};
