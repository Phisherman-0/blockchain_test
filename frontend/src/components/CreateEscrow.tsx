/**
 * CreateEscrow.tsx
 *
 * Form for creating a new escrow.
 *
 * USER FLOW:
 * 1. Fill in recipient address + description
 * 2. Click "Create Escrow"
 * 3. Hook calls backend → gets unsigned tx bytes
 * 4. Wallet popup appears for user to approve
 * 5. On success: transaction digest is shown
 *    (user can then look up the new escrow object ID from the tx)
 */

import React, { useState } from 'react';
import { useEscrowActions } from '../hooks/useEscrow';
import { Toast } from '../types';

interface Props {
  onSuccess: (escrowId: string) => void;
  addToast: (t: Omit<Toast, 'id'>) => void;
}

export function CreateEscrow({ onSuccess, addToast }: Props) {
  const [recipient, setRecipient] = useState('');
  const [description, setDescription] = useState('');
  const [lastDigest, setLastDigest] = useState<string | null>(null);

  const { createEscrow, isLoading, error } = useEscrowActions((msg, digest) => {
    addToast({ title: 'Transaction Confirmed', message: msg, type: 'success' });
    setLastDigest(digest);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient.trim() || !description.trim()) return;

    const digest = await createEscrow(recipient.trim(), description.trim());
    if (digest) {
      // After creation, the user needs to look up the escrow object ID
      // from the transaction effects on-chain (via Sui explorer)
      addToast({
        title: 'Next Step',
        message: 'Find your Escrow Object ID in the tx on Sui Explorer, then deposit funds.',
        type: 'info',
      });
    }
  };

  return (
    <div className="card">
      <h2 style={{ marginBottom: '0.25rem' }}>🔐 Create Escrow</h2>
      <p style={{ marginBottom: '1.5rem', fontSize: '0.875rem' }}>
        Lock an agreement between a payer and recipient on-chain.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="recipient-address">
            Recipient Address
          </label>
          <input
            id="recipient-address"
            type="text"
            className="form-input"
            placeholder="0x..."
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="escrow-description">
            Description / Memo
          </label>
          <textarea
            id="escrow-description"
            className="form-textarea"
            placeholder="e.g. Payment for website design — 2 SUI"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>

        {error && (
          <div
            style={{
              padding: '0.7rem 1rem',
              background: 'rgba(252,129,129,0.08)',
              border: '1px solid rgba(252,129,129,0.25)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--status-cancelled)',
              fontSize: '0.8rem',
              marginBottom: '1rem',
            }}
          >
            {error}
          </div>
        )}

        <button
          id="btn-create-escrow"
          type="submit"
          className="btn btn-primary btn-full"
          disabled={isLoading || !recipient || !description}
        >
          {isLoading ? (
            <>
              <span className="spinner" />
              Waiting for wallet…
            </>
          ) : (
            '🔐 Create Escrow'
          )}
        </button>
      </form>

      {lastDigest && (
        <div style={{ marginTop: '1.25rem' }}>
          <div className="divider" />
          <div className="data-item">
            <div className="data-label">Transaction Digest</div>
            <div className="data-value mono">{lastDigest}</div>
          </div>
          <p style={{ fontSize: '0.78rem', marginTop: '0.6rem' }}>
            🔍 View on{' '}
            <a
              href={`https://suiexplorer.com/txblock/${lastDigest}?network=testnet`}
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--sui-blue)' }}
            >
              Sui Explorer
            </a>{' '}
            to find your Escrow Object ID.
          </p>
        </div>
      )}
    </div>
  );
}
