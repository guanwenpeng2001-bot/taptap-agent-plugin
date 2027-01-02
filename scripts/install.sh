#!/usr/bin/env bash
set -euo pipefail

# Install the TapTap Platform Full-Lifecycle Plugin & Skills for one or more AI Agents on macOS/Linux.
# Usage: ./scripts/install.sh --target [antigravity|claude|codex|cursor|gemini|opencode|all]

TARGET="antigravity"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --target|-t)
      TARGET="${2:-antigravity}"
      shift 2
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
SKILLS_SRC="$REPO_ROOT/skills"

copy_skills_to() {
  local dest="$1"
  mkdir -p "$dest"
  for dir in "$SKILLS_SRC"/*/; do
    local name
    name="$(basename "$dir")"
    rm -rf "$dest/$name"
    cp -R "$dir" "$dest/$name"
  done
  echo "  Installed skills -> $dest"
}

install_antigravity() {
  local dest="$HOME/.gemini/config/plugins/taptap"
  rm -rf "$dest"
  mkdir -p "$dest"
  cp "$REPO_ROOT/plugin.json" "$REPO_ROOT/README.md" "$dest/"
  [[ -f "$REPO_ROOT/THIRD_PARTY_NOTICES.md" ]] && cp "$REPO_ROOT/THIRD_PARTY_NOTICES.md" "$dest/"
  cp -R "$REPO_ROOT/assets" "$REPO_ROOT/rules" "$SKILLS_SRC" "$dest/"
  [[ -d "$REPO_ROOT/vendor" ]] && cp -R "$REPO_ROOT/vendor" "$dest/"
  echo "[Antigravity] Installed native plugin -> $dest"
}

install_claude() {
  echo "[Claude Code] Installing skills..."
  copy_skills_to "$HOME/.claude/skills"
}

install_codex() {
  echo "[OpenAI Codex] Installing skills..."
  copy_skills_to "$HOME/.codex/skills"
}

install_cursor() {
  echo "[Cursor] Installing skills..."
  copy_skills_to "$HOME/.cursor/skills"
}

install_gemini() {
  echo "[Gemini CLI] Installing skills..."
  copy_skills_to "$HOME/.gemini/skills"
}

install_opencode() {
  echo "[OpenCode] Installing skills..."
  copy_skills_to "$HOME/.config/opencode/skills"
}

case "$TARGET" in
  antigravity) install_antigravity ;;
  claude)      install_claude ;;
  codex)       install_codex ;;
  cursor)      install_cursor ;;
  gemini)      install_gemini ;;
  opencode)    install_opencode ;;
  all)
    install_antigravity
    install_claude
    install_codex
    install_cursor
    install_gemini
    install_opencode
    ;;
  *)
    echo "Unsupported target: $TARGET (expected: antigravity|claude|codex|cursor|gemini|opencode|all)" >&2
    exit 1
    ;;
esac

echo ""
echo "Done! Optional TapTap CLI setup:"
echo "  npm i -g @taptap/cli"
echo "  taptap-cli auth login --no-wait --json"
