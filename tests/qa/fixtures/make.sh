#!/bin/sh
# Rebuilds the QA fixtures (macOS: uses `say` + `afconvert`). Run from the repo root.
set -e
cd "$(dirname "$0")"
say -v Rishi -r 150 "Hi. I started minoxidil about five weeks ago. My hair fall has increased a lot since I started, and I am worried. Is that normal?" -o en.aiff
say -v Rishi -r 140 "Bhai, hair fall badh gaya hai. Kya ye normal hai? Main paanch hafte se minoxidil laga raha hoon." -o hinglish.aiff
say -v Rishi -r 150 "I have chest pain and my heart is racing since I started this product." -o redflag.aiff
say -v Rishi -r 130 "$(printf 'My hair fall has increased since I started the treatment and I want to know whether this is normal or whether I should stop. %.0s' 1 2 3 4 5)" -o long.aiff
for f in en hinglish redflag long; do afconvert -f WAVE -d LEI16@16000 -c 1 $f.aiff $f.wav && rm $f.aiff; done
python3 - <<'PY'
import wave, struct, random, math
w = wave.open('silent.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)
w.writeframes(b''.join(struct.pack('<h', random.randint(-3, 3)) for _ in range(160000))); w.close()
W, H = 640, 480
Y = bytearray(W * H)
for y in range(H):
    for x in range(W):
        base = 120 + 40 * math.sin(x / 37.0) * math.cos(y / 29.0)
        stripe = 35 if ((x // 6) + (y // 6)) % 2 else -35
        Y[y * W + x] = max(16, min(235, int(base + stripe)))
U = bytes([118]) * (W * H // 4); V = bytes([140]) * (W * H // 4)
with open('camera.y4m', 'wb') as f:
    f.write(f'YUV4MPEG2 W{W} H{H} F15:1 Ip A1:1 C420jpeg\n'.encode())
    for _ in range(30): f.write(b'FRAME\n' + bytes(Y) + U + V)
PY
cd - >/dev/null
node tests/qa/fixtures/make-images.mjs
