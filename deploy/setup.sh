#!/bin/bash
# ═══════════════════════════════════════════════════════════════
# Setup SalesCheck Frontend
# ═══════════════════════════════════════════════════════════════
#
# The frontend runs as an Nginx container behind a reverse proxy (e.g., Traefik).
#
# Usage: sudo ./setup.sh
# ═══════════════════════════════════════════════════════════════

set -e

INSTALL_DIR="/var/www/salescheck"
N8N_COMPOSE="/path/to/your/docker-compose.yml"

echo "═══ SalesCheck — Pre-Production Setup ═══"
echo ""

# ── 1. Verify that the repo is cloned ──
if [ ! -d "$INSTALL_DIR/frontend" ]; then
    echo "ERROR: $INSTALL_DIR/frontend not found."
    echo "Clone the repo first: git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git $INSTALL_DIR"
    exit 1
fi
echo "[OK] Repository found"

# ── 2. Remove standalone Nginx config (not needed with Traefik) ──
if [ -f /etc/nginx/sites-enabled/salescheck.conf ]; then
    rm -f /etc/nginx/sites-enabled/salescheck.conf
    rm -f /etc/nginx/sites-available/salescheck.conf
    nginx -t && systemctl reload nginx 2>/dev/null || true
    echo "[OK] Standalone Nginx config removed"
fi

# ── 3. Verify n8n docker-compose ──
if [ ! -f "$N8N_COMPOSE" ]; then
    echo "ERROR: $N8N_COMPOSE not found."
    exit 1
fi
echo "[OK] n8n Docker compose found"

echo ""
echo "═══ Setup completed! ═══"
echo ""
echo "Next step: add the salescheck service to your docker-compose."
echo "See instructions in deploy/README-DOCKER.md"
echo "or manually add the block to the file $N8N_COMPOSE"
