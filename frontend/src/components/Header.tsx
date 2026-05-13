/**
 * Header.tsx
 *
 * App header with logo and ConnectButton from dapp-kit.
 *
 * ConnectButton handles the full wallet connection lifecycle:
 * - Displays "Connect Wallet" when disconnected
 * - Shows connected address when connected
 * - Manages wallet selection modal (Sui Wallet, Suiet, etc.)
 */

import React from 'react';
import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';

export function Header() {
  const account = useCurrentAccount();

  return (
    <header className="app-header">
      <a className="app-logo" href="/" aria-label="SuiEscrow Home">
        <div className="logo-icon">🔐</div>
        <span className="logo-text">
          Sui<span>Escrow</span>
        </span>
      </a>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {account && (
          <span
            style={{
              fontSize: '0.78rem',
              color: 'var(--text-secondary)',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--color-border-soft)',
              padding: '0.3rem 0.75rem',
              borderRadius: '999px',
            }}
          >
            🟢 Testnet
          </span>
        )}

        {/* dapp-kit ConnectButton: handles all wallet UI automatically */}
        <ConnectButton />
      </div>
    </header>
  );
}
