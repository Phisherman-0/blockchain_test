#!/usr/bin/env bash
# =============================================================
# deploy.sh — Deploy the Escrow Move contract to Sui Testnet
#
# Prerequisites:
#   - Sui CLI installed: https://docs.sui.io/guides/developer/getting-started/sui-install
#   - Active wallet with testnet SUI (get from faucet)
#   - Run from the repo ROOT directory
#
# Usage:
#   chmod +x scripts/deploy.sh
#   ./scripts/deploy.sh [testnet|devnet]
# =============================================================

set -e  # Exit immediately on any error

NETWORK="${1:-testnet}"
CONTRACT_DIR="contracts/escrow"

echo ""
echo "╔════════════════════════════════════════╗"
echo "║   Sui Escrow Contract Deployment       ║"
echo "╚════════════════════════════════════════╝"
echo ""
echo "🌐 Network:  $NETWORK"
echo "📁 Contract: $CONTRACT_DIR"
echo ""

# ── Step 1: Verify Sui CLI is installed ──────────────────────
if ! command -v sui &> /dev/null; then
  echo "❌ ERROR: 'sui' CLI not found."
  echo "   Install from: https://docs.sui.io/guides/developer/getting-started/sui-install"
  exit 1
fi

SUI_VERSION=$(sui --version)
echo "✅ Sui CLI found: $SUI_VERSION"

# ── Step 2: Check active wallet ──────────────────────────────
ACTIVE_ADDRESS=$(sui client active-address)
echo "👛 Active wallet: $ACTIVE_ADDRESS"

# ── Step 3: Check balance ─────────────────────────────────────
echo ""
echo "💰 Checking balance..."
sui client balance 2>/dev/null || echo "   (Could not fetch balance — ensure you're on $NETWORK)"

echo ""
echo "   If balance is 0, request testnet SUI from the faucet:"
echo "   👉 https://faucet.sui.io/?network=testnet"
echo "   Or run: curl --location --request POST 'https://faucet.testnet.sui.io/gas' \\"
echo "           --header 'Content-Type: application/json' \\"
echo "           --data-raw '{\"FixedAmountRequest\":{\"recipient\":\"$ACTIVE_ADDRESS\"}}'"
echo ""
read -p "Press ENTER when ready to deploy (ensure you have testnet SUI)..."

# ── Step 4: Build the Move package ────────────────────────────
echo ""
echo "🔨 Building Move package..."
cd "$CONTRACT_DIR"
sui move build

echo "✅ Build successful!"

# ── Step 5: Publish the package ───────────────────────────────
echo ""
echo "🚀 Publishing to $NETWORK..."
echo "   (Your wallet will sign the publish transaction)"
echo ""

PUBLISH_OUTPUT=$(sui client publish \
  --gas-budget 100000000 \
  --network "$NETWORK" \
  --json 2>&1)

# ── Step 6: Extract Package ID from publish output ────────────
PACKAGE_ID=$(echo "$PUBLISH_OUTPUT" | python3 -c "
import json, sys
data = json.load(sys.stdin)
for obj in data.get('objectChanges', []):
    if obj.get('type') == 'published':
        print(obj['packageId'])
        break
" 2>/dev/null || echo "")

cd - > /dev/null  # return to root

if [ -z "$PACKAGE_ID" ]; then
  echo "⚠️  Could not auto-extract Package ID."
  echo "   Please find it manually in the output above under 'packageId'."
  echo ""
  echo "$PUBLISH_OUTPUT"
  echo ""
  read -p "Enter the Package ID manually: " PACKAGE_ID
fi

echo ""
echo "════════════════════════════════════════════"
echo "✅ CONTRACT DEPLOYED SUCCESSFULLY!"
echo "════════════════════════════════════════════"
echo ""
echo "📦 Package ID: $PACKAGE_ID"
echo ""

# ── Step 7: Auto-update .env files ────────────────────────────
echo "📝 Updating environment files..."

# Backend .env
if [ -f "backend/.env" ]; then
  # Replace existing PACKAGE_ID line
  sed -i.bak "s|^PACKAGE_ID=.*|PACKAGE_ID=$PACKAGE_ID|" backend/.env
  echo "   ✅ Updated backend/.env"
else
  # Create from example
  cp backend/.env.example backend/.env
  sed -i.bak "s|^PACKAGE_ID=.*|PACKAGE_ID=$PACKAGE_ID|" backend/.env
  sed -i.bak "s|^SUI_NETWORK=.*|SUI_NETWORK=$NETWORK|" backend/.env
  echo "   ✅ Created backend/.env from template"
fi

# Frontend .env
if [ -f "frontend/.env" ]; then
  sed -i.bak "s|^VITE_PACKAGE_ID=.*|VITE_PACKAGE_ID=$PACKAGE_ID|" frontend/.env
  echo "   ✅ Updated frontend/.env"
else
  cp frontend/.env.example frontend/.env
  sed -i.bak "s|^VITE_PACKAGE_ID=.*|VITE_PACKAGE_ID=$PACKAGE_ID|" frontend/.env
  echo "   ✅ Created frontend/.env from template"
fi

# Cleanup backup files
rm -f backend/.env.bak frontend/.env.bak

echo ""
echo "🎉 Ready! Next steps:"
echo ""
echo "   1. Add your ADMIN_PRIVATE_KEY to backend/.env"
echo "      Run: sui keytool export --key-identity $ACTIVE_ADDRESS"
echo ""
echo "   2. Start the backend:"
echo "      cd backend && npm run dev"
echo ""
echo "   3. Start the frontend:"
echo "      cd frontend && npm run dev"
echo ""
echo "   4. View on Sui Explorer:"
echo "      https://suiexplorer.com/object/$PACKAGE_ID?network=$NETWORK"
echo ""
