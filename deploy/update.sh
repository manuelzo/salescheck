#!/bin/bash
# ═══════════════════════════════════════════════════════════════
# Update the SalesCheck frontend on the VPS
# ═══════════════════════════════════════════════════════════════
#
# Usage: ./update.sh
# Performs a git pull and reloads Nginx (if necessary).
# ═══════════════════════════════════════════════════════════════

set -e

INSTALL_DIR="/var/www/salescheck"
BRANCH="main"

cd "$INSTALL_DIR"

echo "Pulling from origin/$BRANCH..."
git pull origin "$BRANCH"

echo ""
echo "[OK] Frontend updated."
echo "Nginx does not require a reload for static files."
