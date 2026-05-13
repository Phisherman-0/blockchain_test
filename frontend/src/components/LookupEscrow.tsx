/**
 * LookupEscrow.tsx
 *
 * Simple form to load any escrow object by its on-chain ID.
 * This is how you "query state from chain" — paste the object ID
 * and the app fetches its current state via the backend RPC call.
 */

import React, { useState } from 'react';

interface Props {
  onLoad: (escrowId: string) => void;
  initialId?: string;
}

export function LookupEscrow({ onLoad, initialId = '' }: Props) {
  const [escrowId, setEscrowId] = useState(initialId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = escrowId.trim();
    if (!trimmed) return;
    onLoad(trimmed);
  };

  return (
    <div className="card">
      <h2 style={{ marginBottom: '0.25rem' }}>🔍 View Escrow</h2>
      <p style={{ marginBottom: '1.5rem', fontSize: '0.875rem' }}>
        Enter an Escrow Object ID to view its current on-chain state.
      </p>
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.65rem' }}>
        <input
          id="escrow-id-input"
          type="text"
          className="form-input"
          placeholder="0x… (Escrow Object ID)"
          value={escrowId}
          onChange={(e) => setEscrowId(e.target.value)}
          style={{ flex: 1 }}
        />
        <button
          id="btn-load-escrow"
          type="submit"
          className="btn btn-primary"
          disabled={!escrowId.trim()}
        >
          Load
        </button>
      </form>

      <p style={{ marginTop: '0.85rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        💡 Find the Object ID in the tx effects after creating an escrow on{' '}
        <a
          href="https://suiexplorer.com/?network=testnet"
          target="_blank"
          rel="noreferrer"
          style={{ color: 'var(--sui-blue)' }}
        >
          Sui Explorer
        </a>
        .
      </p>
    </div>
  );
}
