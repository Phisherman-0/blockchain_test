# SuiEscrow — Decentralized Escrow dApp on Sui

A production-structured, full-stack dApp demonstrating smart contracts, blockchain transactions, and on-chain state on the **Sui** blockchain.

---

## 📁 Monorepo Structure

```
block_test/
├── contracts/
│   └── escrow/
│       ├── Move.toml              # Move package manifest
│       └── sources/
│           └── escrow.move        # Smart contract (Move language)
│
├── backend/
│   ├── src/
│   │   ├── suiClient.ts           # Singleton RPC client
│   │   ├── suiService.ts          # Blockchain service layer (build txs, query objects)
│   │   ├── escrow.routes.ts       # Express REST routes
│   │   └── index.ts               # Server entry point
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.tsx          # Navbar + ConnectButton
│   │   │   ├── CreateEscrow.tsx    # Create escrow form
│   │   │   ├── EscrowDetail.tsx    # View + interact with escrow
│   │   │   ├── LookupEscrow.tsx    # Load escrow by object ID
│   │   │   ├── StatusBadge.tsx     # Colour-coded status pill
│   │   │   └── ToastContainer.tsx  # Toast notifications
│   │   ├── hooks/
│   │   │   ├── useEscrow.ts        # All blockchain action hooks
│   │   │   └── useToast.ts         # Toast state hook
│   │   ├── api.ts                  # REST API client
│   │   ├── constants.ts            # Package ID, targets, labels
│   │   ├── types.ts                # Shared TypeScript types
│   │   ├── App.tsx                 # Root component
│   │   ├── main.tsx                # React entry + providers
│   │   └── index.css               # Global design system
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── scripts/
│   ├── deploy.sh                   # Contract deployment script
│   └── setup.sh                    # One-time dependency setup
│
├── .gitignore
└── README.md
```

---

## 🧠 How Sui Works — Key Concepts

### Objects & Ownership
Everything on Sui is an **Object** with a unique 32-byte ID. Unlike Ethereum where state lives in contract storage maps, Sui objects are first-class entities:

| Ownership Type | Description | Used For |
|---|---|---|
| **Owned** | Belongs to one address | User coins, personal items |
| **Shared** | Anyone can transact on it | This Escrow — both parties interact |
| **Frozen** | Immutable, read-only | Published packages/modules |

The Escrow object is **shared** — `transfer::share_object()` makes it accessible to both payer and recipient without needing a single owner.

### Coins in Sui
SUI tokens are stored as `Coin<SUI>` objects in your wallet — not a number in a mapping. To send SUI:
1. Use `tx.splitCoins()` to extract the exact amount from an existing coin
2. Pass the split coin directly to the Move function
3. The function merges it into a `Balance<SUI>` inside the escrow

### Programmable Transaction Blocks (PTBs)
Every Sui transaction is a PTB — a batch of move calls, transfers, and splits that **execute atomically**. The backend builds these as `TransactionBlock` objects and serializes them to base64 bytes. The frontend deserializes and sends to the wallet for signing.

---

## ⚙️ Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | ≥ 18 | [nodejs.org](https://nodejs.org) |
| Sui CLI | latest | [docs.sui.io](https://docs.sui.io/guides/developer/getting-started/sui-install) |
| Rust | latest stable | [rustup.rs](https://rustup.rs) (needed for Sui CLI) |
| Sui Wallet | latest | [Chrome Extension](https://chrome.google.com/webstore/detail/sui-wallet/opcgpfmipidbgpenhmajoajpbobppdil) |

---

## 🚀 Setup & Deployment (Step by Step)

### Step 1 — Clone and install dependencies

```bash
cd block_test
chmod +x scripts/setup.sh scripts/deploy.sh
./scripts/setup.sh
```

This installs all Node.js dependencies for backend and frontend, and copies `.env.example` → `.env`.

---

### Step 2 — Set up a Sui wallet and get testnet SUI

```bash
# Create a new wallet (or import existing)
sui client new-address ed25519

# Check your active address
sui client active-address

# Switch network to testnet
sui client switch --env testnet

# Request test tokens from faucet
curl --location --request POST 'https://faucet.testnet.sui.io/gas' \
  --header 'Content-Type: application/json' \
  --data-raw '{"FixedAmountRequest":{"recipient":"<YOUR_ADDRESS>"}}'

# Verify balance (should show ~1 SUI)
sui client balance
```

> 💡 You can also get faucet tokens at: https://faucet.sui.io/?network=testnet

---

### Step 3 — Deploy the Move smart contract

```bash
./scripts/deploy.sh testnet
```

This script:
1. Builds the Move package (`sui move build`)
2. Publishes to testnet (`sui client publish`)
3. Extracts the **Package ID** from the output
4. **Auto-updates** both `backend/.env` and `frontend/.env` with the Package ID

After deploy you'll see:
```
✅ CONTRACT DEPLOYED SUCCESSFULLY!
📦 Package ID: 0xabc123...
```

> View it on Sui Explorer: `https://suiexplorer.com/object/<PACKAGE_ID>?network=testnet`

---

### Step 4 — Configure the backend admin key

The backend needs a keypair for building transactions (not for holding funds):

```bash
# Export your key (base64 format)
sui keytool export --key-identity <YOUR_ADDRESS>

# Paste the output into backend/.env
# ADMIN_PRIVATE_KEY=<base64_key>
```

Edit `backend/.env`:
```env
SUI_NETWORK=testnet
PACKAGE_ID=0x<your_deployed_package_id>
ADMIN_PRIVATE_KEY=<your_base64_private_key>
PORT=3001
```

Edit `frontend/.env`:
```env
VITE_PACKAGE_ID=0x<your_deployed_package_id>
```

---

### Step 5 — Run the backend

```bash
cd backend
npm run dev
```

```
🚀 Sui Escrow Backend running on http://localhost:3001
📡 Connected to Sui testnet
📦 Package ID: 0xabc123...
```

Test it:
```bash
curl http://localhost:3001/health
```

---

### Step 6 — Run the frontend

In a new terminal:
```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 🔄 End-to-End Flow

```
User (Browser)              Frontend (React)           Backend (Node.js)         Sui Blockchain
     │                           │                           │                         │
     │  Click "Create Escrow"    │                           │                         │
     │──────────────────────────▶│                           │                         │
     │                           │  POST /escrow/create      │                         │
     │                           │──────────────────────────▶│                         │
     │                           │                           │  Build TransactionBlock │
     │                           │                           │  (unsigned)             │
     │                           │  { txBytes: "base64..." } │                         │
     │                           │◀──────────────────────────│                         │
     │                           │                           │                         │
     │                           │  signAndExecute(txBytes)  │                         │
     │  Wallet popup appears     │                           │                         │
     │◀──────────────────────────│                           │                         │
     │  User approves ✅         │                           │                         │
     │──────────────────────────▶│                           │                         │
     │                           │                           │  Submit signed tx       │
     │                           │──────────────────────────────────────────────────▶ │
     │                           │                           │                         │  Execute Move function
     │                           │                           │                         │  Create Escrow object
     │                           │                           │  { digest: "0x..." }    │
     │                           │◀─────────────────────────────────────────────────── │
     │  Show tx digest + link    │                           │                         │
     │◀──────────────────────────│                           │                         │
     │                           │                           │                         │
     │  Paste Object ID, click   │                           │                         │
     │  "Load"                   │                           │                         │
     │──────────────────────────▶│  GET /escrow/:id          │                         │
     │                           │──────────────────────────▶│                         │
     │                           │                           │  suiClient.getObject()  │
     │                           │                           │──────────────────────▶  │
     │                           │                           │  { payer, recipient,    │
     │                           │                           │    amount, status }     │
     │                           │                           │◀─────────────────────── │
     │  Display escrow state     │◀──────────────────────────│                         │
     │◀──────────────────────────│                           │                         │
```

---

## 🌐 REST API Reference

### `POST /escrow/create`
Build an unsigned transaction to create an escrow.
```json
// Request
{ "recipient": "0x...", "description": "Web design payment", "sender": "0x..." }

// Response
{ "success": true, "txBytes": "base64_encoded_tx..." }
```

### `POST /escrow/deposit`
Build an unsigned transaction to deposit SUI.
```json
// Request
{ "escrowId": "0x...", "amountSui": 1.5, "sender": "0x..." }

// Response
{ "success": true, "txBytes": "...", "amountMist": 1500000000 }
```

### `POST /escrow/release`
Build an unsigned transaction to release funds to recipient.
```json
// Request
{ "escrowId": "0x...", "sender": "0x..." }
```

### `POST /escrow/cancel`
Build an unsigned transaction to cancel and refund.
```json
// Request
{ "escrowId": "0x...", "sender": "0x..." }
```

### `GET /escrow/:id`
Fetch current on-chain state of an escrow object.
```json
// Response
{
  "success": true,
  "escrow": {
    "id": "0x...",
    "payer": "0x...",
    "recipient": "0x...",
    "amountMist": 1000000000,
    "amountSui": 1.0,
    "status": 1,
    "description": "Web design payment"
  }
}
```

### `GET /escrow/:id/events`
Fetch all events emitted by this escrow.

---

## 🔐 Security Model

| Concern | How it's handled |
|---|---|
| **Private keys** | Never leave the user's wallet extension |
| **Who can release** | Move contract checks `caller == escrow.payer` |
| **Who can cancel** | Same — only payer, and only before release |
| **Double-spend** | Prevented by status state machine (PENDING → FUNDED → RELEASED/CANCELLED) |
| **Re-entrancy** | Status updated BEFORE funds transferred in Move |
| **Backend trust** | Backend only builds unsigned txs — user always approves in wallet |

---

## 📖 Move Contract: Status State Machine

```
[PENDING] ──deposit()──▶ [FUNDED] ──release()──▶ [RELEASED]
    │                        │
    └──cancel()──▶ [CANCELLED]
                        │
                    cancel() ──▶ [CANCELLED]
```

Each state transition emits an on-chain event that the backend indexes.

---

## 🛠 Useful Commands

```bash
# Rebuild contract after changes
cd contracts/escrow && sui move build

# Run Move tests (add tests in sources/escrow_tests.move)
cd contracts/escrow && sui move test

# Check active Sui environment
sui client envs
sui client active-env

# Inspect a deployed package
sui client object <PACKAGE_ID>

# Inspect an escrow object
sui client object <ESCROW_OBJECT_ID>

# Watch for events
sui client events --package <PACKAGE_ID> --module escrow
```

---

## 📚 Further Reading

- [Sui Move Book](https://move-book.com/)
- [Sui Object Model](https://docs.sui.io/concepts/object-model)
- [dapp-kit Docs](https://sdk.mystenlabs.com/dapp-kit)
- [Programmable Transaction Blocks](https://docs.sui.io/concepts/transactions/prog-txn-blocks)
- [Sui Testnet Explorer](https://suiexplorer.com/?network=testnet)
