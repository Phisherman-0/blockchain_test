#!/usr/bin/env bash
# =============================================================
# setup.sh — One-time local development setup
#
# Run this ONCE after cloning the repo.
# Installs all Node dependencies for backend + frontend.
#
# Usage:
#   chmod +x scripts/setup.sh
#   ./scripts/setup.sh
# =============================================================

set -e

echo ""
echo "╔═══════════════════════════════════════╗"
echo "║   Sui Escrow — Local Dev Setup        ║"
echo "╚═══════════════════════════════════════╝"
echo ""

# ── Check Node.js ─────────────────────────────────────────────
if ! command -v node &> /dev/null; then
  echo "❌ Node.js not found. Install v18+ from https://nodejs.org"
  exit 1
fi

NODE_VER=$(node --version)
echo "✅ Node.js: $NODE_VER"

# ── Check npm ─────────────────────────────────────────────────
NPM_VER=$(npm --version)
echo "✅ npm: $NPM_VER"

# ── Install backend dependencies ──────────────────────────────
echo ""
echo "📦 Installing backend dependencies..."
cd backend
npm install
cd ..
echo "✅ Backend dependencies installed"

# ── Install frontend dependencies ─────────────────────────────
echo ""
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..
echo "✅ Frontend dependencies installed"

# ── Copy env files if they don't exist ───────────────────────
echo ""
echo "📋 Setting up environment files..."

if [ ! -f "backend/.env" ]; then
  cp backend/.env.example backend/.env
  echo "   ✅ Created backend/.env (fill in PACKAGE_ID and ADMIN_PRIVATE_KEY)"
else
  echo "   ℹ️  backend/.env already exists — skipping"
fi

if [ ! -f "frontend/.env" ]; then
  cp frontend/.env.example frontend/.env
  echo "   ✅ Created frontend/.env (fill in VITE_PACKAGE_ID after deploy)"
else
  echo "   ℹ️  frontend/.env already exists — skipping"
fi

# ── Check for Sui CLI ─────────────────────────────────────────
echo ""
if command -v sui &> /dev/null; then
  echo "✅ Sui CLI: $(sui --version)"
else
  echo "⚠️  Sui CLI not found."
  echo "   Install it with:"
  echo "   cargo install --locked --git https://github.com/MystenLabs/sui.git --branch testnet sui"
  echo "   Or follow: https://docs.sui.io/guides/developer/getting-started/sui-install"
fi

echo ""
echo "════════════════════════════════════════════"
echo "✅ Setup complete!"
echo "════════════════════════════════════════════"
echo ""
echo "Next steps:"
echo ""
echo "  1. Deploy the contract:"
echo "     ./scripts/deploy.sh testnet"
echo ""
echo "  2. Start the backend (new terminal):"
echo "     cd backend && npm run dev"
echo ""
echo "  3. Start the frontend (new terminal):"
echo "     cd frontend && npm run dev"
echo ""
echo "  4. Open http://localhost:5173"
echo ""
