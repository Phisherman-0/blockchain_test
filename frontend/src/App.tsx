/**
 * App.tsx — Root Application Component
 *
 * Orchestrates the full UI:
 * - Tab navigation (Create | View)
 * - Wallet connection gate
 * - Toast notifications
 * - Passes escrow ID between Create → View flows
 */

import React, { useState } from 'react';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { Header } from './components/Header';
import { CreateEscrow } from './components/CreateEscrow';
import { EscrowDetail } from './components/EscrowDetail';
import { LookupEscrow } from './components/LookupEscrow';
import { ToastContainer } from './components/ToastContainer';
import { useToast } from './hooks/useToast';
import { Toast } from './types';

type Tab = 'create' | 'view';

export default function App() {
  const account = useCurrentAccount();
  const { toasts, addToast, removeToast } = useToast();

  const [activeTab, setActiveTab] = useState<Tab>('create');
  const [activeEscrowId, setActiveEscrowId] = useState<string | null>(null);

  // When a new escrow is created, switch to View tab with that ID
  const handleEscrowCreated = (escrowId: string) => {
    setActiveEscrowId(escrowId);
    setActiveTab('view');
  };

  // Wrapped addToast to match the Omit<Toast,'id'> signature
  const toast = (t: Omit<Toast, 'id'>) => addToast(t);

  return (
    <div className="app-layout">
      <Header />

      <main className="app-main">
        {/* ── HERO ── */}
        <section className="hero">
          <div className="hero-badge">
            <span>⛓</span> Built on Sui Blockchain
          </div>
          <h1>Trustless Escrow,<br />On-Chain</h1>
          <p>
            Lock funds in a smart contract. Release only when you're satisfied.
            No banks. No middlemen. Just code.
          </p>
        </section>

        {/* ── WALLET GATE ── */}
        {!account ? (
          <div className="card">
            <div className="connect-prompt">
              <div className="connect-icon">🔗</div>
              <h3>Connect Your Wallet</h3>
              <p style={{ maxWidth: 360 }}>
                Connect a Sui-compatible wallet (Sui Wallet, Suiet, or Martian)
                to create and manage escrows on-chain.
              </p>
              <div
                style={{
                  marginTop: '0.5rem',
                  padding: '0.85rem 1.25rem',
                  background: 'rgba(77,162,255,0.06)',
                  border: '1px solid rgba(77,162,255,0.18)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)',
                  maxWidth: 420,
                  lineHeight: 1.7,
                }}
              >
                <strong style={{ color: 'var(--sui-blue)' }}>How it works:</strong>{' '}
                Your wallet holds your private key locally. When you approve a
                transaction, the wallet signs it and broadcasts it to the Sui
                network — the app never sees your key.
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* ── TABS ── */}
            <div className="tabs" role="tablist">
              <button
                id="tab-create"
                className={`tab-btn ${activeTab === 'create' ? 'active' : ''}`}
                role="tab"
                aria-selected={activeTab === 'create'}
                onClick={() => setActiveTab('create')}
              >
                🔐 Create Escrow
              </button>
              <button
                id="tab-view"
                className={`tab-btn ${activeTab === 'view' ? 'active' : ''}`}
                role="tab"
                aria-selected={activeTab === 'view'}
                onClick={() => setActiveTab('view')}
              >
                🔍 View Escrow
              </button>
            </div>

            {/* ── TAB PANELS ── */}
            {activeTab === 'create' && (
              <div
                style={{ display: 'grid', gap: '1.25rem', gridTemplateColumns: '1fr' }}
                role="tabpanel"
              >
                <CreateEscrow
                  onSuccess={handleEscrowCreated}
                  addToast={toast}
                />

                {/* HOW IT WORKS — inline explainer */}
                <div className="card">
                  <h3 style={{ marginBottom: '1rem' }}>⚡ How Payments Flow On-Chain</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {[
                      { step: '1', label: 'Create', desc: 'Payer creates an Escrow object on Sui. Both payer and recipient addresses are stored in the object.' },
                      { step: '2', label: 'Deposit', desc: 'Payer deposits SUI. Coins are locked inside the shared Escrow object — nobody can touch them yet.' },
                      { step: '3', label: 'Release', desc: 'Payer approves delivery. The contract transfers the locked SUI directly to the recipient\'s wallet.' },
                      { step: '4', label: 'Cancel (optional)', desc: 'If the deal falls through, payer cancels. The locked SUI is refunded to the payer automatically.' },
                    ].map(({ step, label, desc }) => (
                      <div
                        key={step}
                        style={{
                          display: 'flex',
                          gap: '1rem',
                          alignItems: 'flex-start',
                          padding: '0.75rem',
                          background: 'rgba(255,255,255,0.025)',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            background: 'var(--gradient-main)',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {step}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.2rem' }}>{label}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'view' && (
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
                role="tabpanel"
              >
                <LookupEscrow
                  onLoad={setActiveEscrowId}
                  initialId={activeEscrowId ?? ''}
                />
                {activeEscrowId && (
                  <EscrowDetail escrowId={activeEscrowId} addToast={toast} />
                )}
              </div>
            )}
          </>
        )}

        {/* ── BOTTOM EXPLAINER (always visible) ── */}
        <div
          className="card"
          style={{ marginTop: '2rem', textAlign: 'center' }}
        >
          <h3 style={{ marginBottom: '0.5rem' }}>🧠 Sui Object Model</h3>
          <p style={{ fontSize: '0.85rem', maxWidth: 600, margin: '0 auto' }}>
            Every escrow is a <strong style={{ color: 'var(--sui-blue)' }}>shared Move object</strong>{' '}
            with a unique on-chain ID. State (payer, recipient, balance, status) lives
            directly on the Sui ledger — no database, no server state. Anyone can
            read it; only the payer can mutate it.
          </p>
        </div>
      </main>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
