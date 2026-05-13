/**
 * main.tsx — Application Root
 *
 * HOW DAPP-KIT WORKS:
 * @mysten/dapp-kit provides React context providers that:
 * 1. SuiClientProvider — injects a configured SuiClient into the tree
 * 2. WalletProvider    — manages wallet connections (Sui Wallet, Suiet, etc.)
 * 3. QueryClientProvider — powers all the data-fetching hooks
 *
 * Any component inside these providers can:
 * - Call useCurrentAccount() to get the connected wallet
 * - Call useSignAndExecuteTransactionBlock() to sign + submit txs
 * - Call useSuiClient() to query the blockchain directly
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SuiClientProvider, WalletProvider } from '@mysten/dapp-kit';
import { getFullnodeUrl } from '@mysten/sui.js/client';
import App from './App';
import './index.css';

// Import dapp-kit default styles (wallet modal, connect button, etc.)
import '@mysten/dapp-kit/dist/index.css';

// TanStack Query client — caches blockchain queries
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,    // Re-fetch after 10 seconds
      retry: 2,
    },
  },
});

// Network config — maps network name to RPC URL
const networks = {
  testnet: { url: getFullnodeUrl('testnet') },
  devnet: { url: getFullnodeUrl('devnet') },
  mainnet: { url: getFullnodeUrl('mainnet') },
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* SuiClientProvider: makes suiClient available throughout the tree */}
      <SuiClientProvider networks={networks} defaultNetwork="testnet">
        {/* WalletProvider: handles wallet discovery, connection, signing */}
        <WalletProvider autoConnect={false}>
          <App />
        </WalletProvider>
      </SuiClientProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
