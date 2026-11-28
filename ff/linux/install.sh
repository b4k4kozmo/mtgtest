#!/usr/bin/env bash
# Install FF Commander Codex as a desktop app on Linux.
# Copies the single-file app to ~/.local/share/ff-codex and adds an entry to
# your application menu. It opens in an app window (no tabs or address bar)
# when Chromium, Chrome, Brave or Edge is installed, otherwise in your default browser.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
src="$here/../dist/ff-commander.html"
[ -f "$src" ] || src="$here/ff-commander.html"
[ -f "$src" ] || { echo "Can't find ff-commander.html next to this script or in ../dist"; exit 1; }
dest="$HOME/.local/share/ff-codex"
mkdir -p "$dest" "$HOME/.local/share/applications"
cp "$src" "$dest/ff-commander.html"
# Name index for Kami Deck Lab (which cards are FF, commander info). Optional.
idx="$(dirname "$src")/ff-index.json"; [ -f "$idx" ] || idx="$here/ff-index.json"
[ -f "$idx" ] && cp "$idx" "$dest/ff-index.json" || true
cp "$here/../app/icons/icon-512.png" "$dest/icon.png" 2>/dev/null || cp "$here/icon-512.png" "$dest/icon.png" 2>/dev/null || true
cat > "$dest/ff-codex" <<'LAUNCH'
#!/usr/bin/env bash
page="file://$HOME/.local/share/ff-codex/ff-commander.html"
# ffcodex:import?QUERY (from Kami Deck Lab) -> page#import?QUERY. QUERY is already URL-encoded, so it passes through unchanged.
case "${1:-}" in
  ffcodex:import\?*) page="$page#import?${1#ffcodex:import?}"; shift ;;
  ffcodex:*) shift ;;
esac
for b in chromium chromium-browser google-chrome google-chrome-stable brave-browser microsoft-edge; do
  if command -v "$b" >/dev/null 2>&1; then exec "$b" --app="$page" --user-data-dir="$HOME/.local/share/ff-codex/profile" "$@"; fi
done
exec xdg-open "$page"
LAUNCH
chmod +x "$dest/ff-codex"
cat > "$HOME/.local/share/applications/ff-codex.desktop" <<DESK
[Desktop Entry]
Type=Application
Name=FF Commander Codex
Comment=Final Fantasy MTG Commander encyclopedia and deck builder
Exec=$dest/ff-codex %u
Icon=$dest/icon.png
Terminal=false
Categories=Game;CardGame;
MimeType=x-scheme-handler/ffcodex;
DESK
update-desktop-database "$HOME/.local/share/applications" >/dev/null 2>&1 || true
xdg-mime default ff-codex.desktop x-scheme-handler/ffcodex >/dev/null 2>&1 || true
echo "Installed. Look for 'FF Commander Codex' in your app menu, or run: $dest/ff-codex"
