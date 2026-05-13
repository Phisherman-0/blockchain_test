/**
 * EscrowDetail.tsx
 *
 * Shows the full state of an on-chain escrow object.
 * Also provides payer actions: deposit, release, cancel.
 *
 * HOW STATE IS READ FROM CHAIN:
 * useEscrowData() polls suiClient.getObject() every 8s.
 * The object fields are parsed and displayed here.
 */

import React, { useState } from 'react';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { useEscrowData, useEscrowActions, useEscrowEvents } from '../hooks/useEscrow';
import { StatusBadge } from './StatusBadge';
import { EscrowStatus, Toast } from '../types';

interface Props {
  escrowId: string;
  addToast: (t: Omit<Toast, 'id'>) => void;
}

function truncate(addr: string, chars = 8) {
  if (addr.length <= chars * 2 + 3) return addr;
  return `${addr.slice(0, chars)}…${addr.slice(-chars)}`;
}

export function EscrowDetail({ escrowId, addToast }: Props) {
  const account = useCurrentAccount();
  const { data: escrow, isLoading, isError, refetch } = useEscrowData(escrowId);
  const { data: events } = useEscrowEvents(escrowId);

  const [depositAmount, setDepositAmount] = useState('');
  const [showDepositInput, setShowDepositInput] = useState(false);

  const { deposit, release, cancel, isLoading: actionLoading, error } =
    useEscrowActions((msg, digest) => {
      addToast({ title: 'Success', message: msg, type: 'success' });
      refetch();
    });

  if (isLoading) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
        <span className="spinner" style={{ margin: '0 auto' }} />
        <p style={{ marginTop: '1rem' }}>Loading escrow from chain…</p>
      </div>
    );
  }

  if (isError || !escrow) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-icon">⚠️</div>
          <p>Could not load escrow. Check the ID and try again.</p>
        </div>
      </div>
    );
  }

  const isPayer = account?.address === escrow.payer;
  const canDeposit = isPayer && (escrow.status === EscrowStatus.PENDING || escrow.status === EscrowStatus.FUNDED);
  const canRelease = isPayer && escrow.status === EscrowStatus.FUNDED;
  const canCancel  = isPayer && escrow.status !== EscrowStatus.RELEASED && escrow.status !== EscrowStatus.CANCELLED;

  const handleDeposit = async () => {
    const amount = parseFloat(depositAmount);
    if (!amount || amount <= 0) return;
    await deposit(escrowId, amount);
    setDepositAmount('');
    setShowDepositInput(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* ── MAIN DETAIL CARD ── */}
      <div className="card">
        <div className="escrow-detail-header">
          <div>
            <h2 style={{ marginBottom: '0.3rem' }}>Escrow Details</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <StatusBadge status={escrow.status} />
              {isPayer && (
                <span
                  style={{
                    fontSize: '0.72rem',
                    color: 'var(--sui-purple)',
                    background: 'rgba(124,94,248,0.12)',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '999px',
                    fontWeight: 600,
                  }}
                >
                  You are the Payer
                </span>
              )}
            </div>
          </div>

          {/* Live amount */}
          <div style={{ textAlign: 'right' }}>
            <div className="amount-display" style={{ justifyContent: 'flex-end' }}>
              <span className="amount-big">{escrow.amountSui.toFixed(4)}</span>
              <span className="amount-unit">SUI</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
              {escrow.amountMist.toLocaleString()} MIST
            </div>
          </div>
        </div>

        <div className="divider" />

        {/* Object fields grid */}
        <div className="data-grid">
          <div className="data-item">
            <div className="data-label">Object ID</div>
            <div className="data-value mono">{truncate(escrow.id, 10)}</div>
          </div>
          <div className="data-item">
            <div className="data-label">Status</div>
            <div className="data-value">{['Pending', 'Funded', 'Released', 'Cancelled'][escrow.status]}</div>
          </div>
          <div className="data-item">
            <div className="data-label">Payer</div>
            <div className="data-value mono">{truncate(escrow.payer)}</div>
          </div>
          <div className="data-item">
            <div className="data-label">Recipient</div>
            <div className="data-value mono">{truncate(escrow.recipient)}</div>
          </div>
        </div>

        {escrow.description && (
          <div className="data-item" style={{ marginTop: '0.5rem' }}>
            <div className="data-label">Description</div>
            <div className="data-value">{escrow.description}</div>
          </div>
        )}

        {/* ── PAYER ACTIONS ── */}
        {isPayer && (
          <>
            <div className="divider" />

            {error && (
              <div
                style={{
                  padding: '0.6rem 0.9rem',
                  background: 'rgba(252,129,129,0.08)',
                  border: '1px solid rgba(252,129,129,0.25)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--status-cancelled)',
                  fontSize: '0.8rem',
                  marginBottom: '0.9rem',
                }}
              >
                {error}
              </div>
            )}

            {/* Deposit input (toggle) */}
            {showDepositInput && canDeposit && (
              <div
                style={{
                  display: 'flex',
                  gap: '0.6rem',
                  alignItems: 'center',
                  marginBottom: '0.85rem',
                  background: 'rgba(77,162,255,0.05)',
                  border: '1px solid rgba(77,162,255,0.2)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.75rem',
                }}
              >
                <input
                  id="deposit-amount"
                  type="number"
                  min="0.001"
                  step="0.001"
                  className="form-input"
                  placeholder="Amount in SUI"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button
                  id="btn-confirm-deposit"
                  className="btn btn-primary btn-sm"
                  disabled={actionLoading || !depositAmount}
                  onClick={handleDeposit}
                >
                  {actionLoading ? <span className="spinner" /> : 'Confirm'}
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowDepositInput(false)}
                >
                  ✕
                </button>
              </div>
            )}

            <div className="escrow-actions">
              {canDeposit && !showDepositInput && (
                <button
                  id="btn-deposit"
                  className="btn btn-secondary"
                  disabled={actionLoading}
                  onClick={() => setShowDepositInput(true)}
                >
                  💰 Deposit SUI
                </button>
              )}

              {canRelease && (
                <button
                  id="btn-release"
                  className="btn btn-primary"
                  disabled={actionLoading}
                  onClick={() => release(escrowId)}
                >
                  {actionLoading ? <span className="spinner" /> : '🚀 Release Funds'}
                </button>
              )}

              {canCancel && (
                <button
                  id="btn-cancel"
                  className="btn btn-danger"
                  disabled={actionLoading}
                  onClick={() => cancel(escrowId)}
                >
                  {actionLoading ? <span className="spinner" /> : '🚫 Cancel & Refund'}
                </button>
              )}
            </div>
          </>
        )}

        {!account && (
          <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Connect your wallet to interact with this escrow.
          </p>
        )}
      </div>

      {/* ── EVENTS CARD ── */}
      {events && events.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>📋 Event History</h3>
          <div className="event-list">
            {events.map((ev, i) => (
              <div key={i} className="event-item">
                <div className="event-dot" />
                <div>
                  <div className="event-type">{ev.type}</div>
                  <div className="event-meta">
                    Tx: {truncate(ev.txDigest, 8)}
                    {ev.timestamp && (
                      <span style={{ marginLeft: '0.75rem' }}>
                        {new Date(Number(ev.timestamp)).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
