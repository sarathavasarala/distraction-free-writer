#!/bin/bash
# Records a 10-second product clip: types an intro line into Distraction Free Writer
# while capturing the screen AND the app's keystroke sounds (via BlackHole).
#
# Usage:  bash scripts/record-product-clip.sh
# Output: product-clip.mp4 in the project root
#
# Note: while recording, your speakers are muted (audio is routed into BlackHole).
# It is restored automatically afterwards.

set -euo pipefail

DURATION="${DURATION:-10}"
TEXT="Hey there! I'm Sarath and this is a distraction free writer that I built"
URL="http://localhost:3000"
OUT="product-clip.mp4"

fail() { echo "ERROR: $*" >&2; exit 1; }

command -v ffmpeg >/dev/null           || fail "ffmpeg not found (brew install ffmpeg)"
command -v SwitchAudioSource >/dev/null || fail "switchaudio-osx not found (brew install switchaudio-osx)"
command -v cliclick >/dev/null         || fail "cliclick not found (brew install cliclick)"

# --- Preflight: BlackHole ----------------------------------------------------
SwitchAudioSource -a -t output | grep -qi blackhole \
  || fail "BlackHole output device not found. Run: brew install --cask blackhole-2ch  (then reboot)"

# --- Dev server --------------------------------------------------------------
DEV_PID=""
if ! curl -sf "$URL" >/dev/null 2>&1; then
  echo "Starting dev server..."
  npm run dev >/tmp/dfw-dev.log 2>&1 &
  DEV_PID=$!
fi
for _ in $(seq 1 60); do
  curl -sf "$URL" >/dev/null 2>&1 && break
  sleep 0.5
done
curl -sf "$URL" >/dev/null 2>&1 || fail "Dev server did not come up on $URL"

cleanup() {
  echo "Cleaning up..."
  [ -n "${ORIG_OUT:-}" ] && SwitchAudioSource -t output -s "$ORIG_OUT" >/dev/null 2>&1 || true
  cliclick kp:esc 2>/dev/null || true
  [ -n "${PROFILE:-}" ] && pkill -f "user-data-dir=$PROFILE" 2>/dev/null || true
  [ -n "${PROFILE:-}" ] && rm -rf "$PROFILE" 2>/dev/null || true
  [ -n "$DEV_PID" ] && kill "$DEV_PID" 2>/dev/null || true
}
trap cleanup EXIT

# --- Route system audio into BlackHole ---------------------------------------
ORIG_OUT="$(SwitchAudioSource -c -t output)"
SwitchAudioSource -t output -s "BlackHole 2ch" >/dev/null

# --- Find avfoundation device indices ----------------------------------------
DEVS="$(ffmpeg -hide_banner -f avfoundation -list_devices true -i '' 2>&1 || true)"
V_ALL="$(printf '%s\n' "$DEVS" | sed -n 's/.*\[\([0-9]\{1,\}\)\] Capture screen.*/\1/p')"
[ -n "$V_ALL" ] || fail "Could not find a screen capture device for ffmpeg"

# --probe: record 1s of every display so you can confirm which index shows the app,
# then re-run with SCREEN_INDEX=<n> if the default picked the wrong one.
if [ "${1:-}" = "--probe" ]; then
  for i in $V_ALL; do
    echo "Probing display index $i -> /tmp/dfw-screen-$i.mp4"
    ffmpeg -y -loglevel error -f avfoundation -capture_cursor 1 \
      -framerate 30 -pixel_format uyvy422 -i "${i}:none" -t 1 \
      -c:v libx264 -preset ultrafast "/tmp/dfw-screen-$i.mp4" || true
  done
  echo "Open /tmp/dfw-screen-*.mp4 to see which display each index captured."
  exit 0
fi

V_IDX="${SCREEN_INDEX:-$(printf '%s\n' "$V_ALL" | head -1)}"
A_IDX="$(printf '%s\n' "$DEVS" \
  | awk '/audio devices/{f=1} f && /BlackHole/ { if (match($0, /\[[0-9]+\]/)) print substr($0, RSTART+1, RLENGTH-2) }' \
  | head -1)"
[ -n "$A_IDX" ] || fail "Could not find BlackHole among ffmpeg audio input devices"

# --- Open the app fullscreen in Chrome (isolated throwaway profile) ----------
[ -d "/Applications/Google Chrome.app" ] || fail "Google Chrome not installed"
PROFILE="$(mktemp -d /tmp/dfw-chrome-profile.XXXXXX)"
open -na "Google Chrome" --args --user-data-dir="$PROFILE" \
  --no-first-run --no-default-browser-check "$URL"
sleep 3
osascript <<'AS'
tell application "Google Chrome" to activate
delay 0.3
tell application "System Events" to tell process "Google Chrome"
  set value of attribute "AXFullScreen" of front window to true
end tell
AS
sleep 1.5

# Click the middle of the Chrome window (works on any display) to focus the editor.
WIN="$(osascript -e 'tell application "System Events" to tell process "Google Chrome"
  get {(position of front window), (size of front window)}
end tell' | tr -d ' ')"
IFS=',' read -r WX WY WW WH <<< "$WIN"
cliclick "c:$((WX + WW / 2)),$((WY + WH / 2))"
sleep 0.3

# --- Record -------------------------------------------------------------------
echo "Recording ${DURATION}s -> $OUT"
ffmpeg -y -loglevel error -f avfoundation \
  -capture_cursor 0 -capture_mouse_clicks 0 \
  -framerate 30 -pixel_format uyvy422 \
  -i "${V_IDX}:${A_IDX}" \
  -t "$DURATION" \
  -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p \
  -c:a aac -b:a 160k -ar 48000 \
  "$OUT" &
FFMPEG_PID=$!

# --- Type the line (starts 0.8s in, ~6.8s at 0.095s/char, leaves a tail) ------
sleep 0.8
osascript - "$TEXT" <<'AS'
on run argv
  set theText to item 1 of argv
  tell application "System Events"
    repeat with ch in theText
      keystroke (contents of ch)
      delay 0.095
    end repeat
  end tell
end run
AS

wait "$FFMPEG_PID"
echo "Done: $OUT"
