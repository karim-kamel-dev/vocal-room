#!/usr/bin/env bash
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
BT=${ANDROID_BUILD_TOOLS:?Set ANDROID_BUILD_TOOLS to Android Build Tools 34}
JAR=${ANDROID_JAR:?Set ANDROID_JAR to the platform android.jar}
KEY=${KEYSTORE_PATH:?Set KEYSTORE_PATH outside the project}
OUT=${1:-$ROOT/build/Vocal-Room-trial.apk}
TEMP=$(mktemp -d); trap 'rm -rf "$TEMP"' EXIT
mkdir -p "$TEMP"/{cls,dex,assets} "$(dirname "$OUT")"
cp "$ROOT/build/index.html" "$TEMP/assets/index.html"
"$BT/aapt2" compile --dir "$ROOT/native/res" -o "$TEMP/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest "${MANIFEST_PATH:-$ROOT/native/AndroidManifest.xml}" -A "$TEMP/assets" -o "$TEMP/assets.apk" "$TEMP/res.zip"
if command -v javac >/dev/null; then
  javac --release 8 -classpath "$JAR" -d "$TEMP/cls" "$ROOT/native/src/dev/karim/vocaltrial/MainActivity.java"
else
  java -jar "${ECJ_JAR:?Install javac or set ECJ_JAR}" -source 8 -target 8 -bootclasspath "$JAR" -proc:none -d "$TEMP/cls" "$ROOT/native/src/dev/karim/vocaltrial/MainActivity.java"
fi
(cd "$TEMP/cls" && zip -q -r "$TEMP/classes.jar" .)
"$BT/d8" --release --min-api 29 --lib "$JAR" --output "$TEMP/dex" "$TEMP/classes.jar"
(cd "$TEMP/dex" && zip -q -0 "$TEMP/assets.apk" classes.dex)
"$BT/zipalign" -f 4 "$TEMP/assets.apk" "$TEMP/aligned.apk"
"$BT/apksigner" sign --ks "$KEY" --ks-key-alias "${KEY_ALIAS:-vocaltrial}" --ks-pass env:KEYSTORE_PASSWORD --key-pass env:KEY_PASSWORD --out "$OUT" "$TEMP/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$OUT"
if "$BT/aapt2" dump permissions "$OUT" | grep -q android.permission.INTERNET; then echo 'Unexpected internet permission'; exit 1; fi
