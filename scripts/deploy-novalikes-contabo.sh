#!/usr/bin/env bash
# Run ON the Contabo server as root (NovaLikes only — do not touch instantviral PM2/DB).
set -euo pipefail

APP_DIR=/var/www/novalikes
APP_NAME=novalikes

cd "$APP_DIR"

echo "== Before =="
git status --short
git rev-parse HEAD
git log -3 --oneline

git pull origin main
npm ci
npm run build
pm2 restart "$APP_NAME"
sleep 5
pm2 status "$APP_NAME"

echo "== Smoke =="
curl -s -o /dev/null -w "Homepage: %{http_code}\n" https://novalikes.com/
curl -s -o /dev/null -w "Sitemap index: %{http_code}\n" https://novalikes.com/sitemap.xml
curl -s -o /dev/null -w "Checkout: %{http_code}\n" https://novalikes.com/checkout
curl -s -o /dev/null -w "Remote webhook GET: %{http_code}\n" https://novalikes.com/api/webhooks/remote-payment

echo "== After =="
git rev-parse HEAD