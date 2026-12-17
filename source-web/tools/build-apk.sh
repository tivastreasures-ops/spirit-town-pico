#!/usr/bin/env bash
# Build the Spirit Town PICO APK without Android Studio or Gradle.
#
# Needs (Ubuntu / Debian packages):  sudo apt-get install openjdk-17-jdk android-sdk-platform-23 android-sdk-build-tools dalvik-exchange zip
#   - android.jar (API 23) from android-sdk-platform-23
#   - aapt2, zipalign, apksigner from android-sdk-build-tools
#   - dx (dalvik-exchange) to turn the Java classes into classes.dex
#
# Run from the repo folder:   bash tools/build-apk.sh
# Output:                     build/spirit-town-pico.apk
#
# Signing: uses KEYSTORE (default: build/spirit-town-test.keystore, made on first run) with KEYSTORE_PASS.
# Keep the same keystore between builds so a new APK installs over the old one without uninstalling.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_SDK:-/usr/lib/android-sdk}"
PLATFORM="${ANDROID_JAR:-$SDK/platforms/android-23/android.jar}"
BT="${BUILD_TOOLS:-$(ls -d "$SDK"/build-tools/*/ | grep -v debian | sort -V | tail -1)}"
AAPT2="$BT/aapt2"; ZIPALIGN="$BT/zipalign"; APKSIGNER="$BT/apksigner"
DX="${DX:-dalvik-exchange}"
OUT="$ROOT/build"
KEYSTORE="${KEYSTORE:-$OUT/spirit-town-test.keystore}"
KEYSTORE_PASS="${KEYSTORE_PASS:-spirittown}"
VERSION_CODE="${VERSION_CODE:-1}"
VERSION_NAME="${VERSION_NAME:-1.0.0}"

for f in "$PLATFORM" "$AAPT2" "$ZIPALIGN" "$APKSIGNER"; do [ -e "$f" ] || { echo "Missing: $f"; exit 1; }; done
command -v "$DX" >/dev/null || { echo "Missing: $DX (apt-get install dalvik-exchange)"; exit 1; }

WORK="$OUT/work"
rm -rf "$WORK"
mkdir -p "$WORK/www" "$WORK/classes" "$WORK/res-flat" "$OUT"

echo "1/6 Copying the game into the APK's assets"
cp "$ROOT/index.html" "$ROOT/styles.css" "$WORK/www/"
cp -r "$ROOT/src" "$WORK/www/src"
# Game art and sound. Left out: reference pictures, source files, retired music and MIDI files (never loaded).
( cd "$ROOT" && find assets -type f \
    ! -path 'assets/references/*' ! -path 'assets/_source/*' \
    ! -path 'assets/music/_superseded/*' ! -path 'assets/music/_tests/*' \
    ! -path 'assets/track-world/tunnel/_to_delete/*' \
    ! -name '*.mid' ! -name '*.zip' ! -name '*.md' ! -name '*.txt' ! -name '*.psd' \
    -print0 | xargs -0 -I{} cp --parents {} "$WORK/www/" )
du -sh "$WORK/www"

echo "2/6 Compiling resources"
"$AAPT2" compile --dir "$ROOT/android/res" -o "$WORK/res-flat/"

echo "3/6 Linking (manifest, resources, assets)"
# aapt2 -A takes a folder that becomes assets/; the game lives in assets/www/.
mkdir -p "$WORK/apk-assets"
mv "$WORK/www" "$WORK/apk-assets/www"
"$AAPT2" link -o "$WORK/unsigned.apk" \
  -I "$PLATFORM" \
  --manifest "$ROOT/android/AndroidManifest.xml" \
  --min-sdk-version 23 --target-sdk-version 32 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  -A "$WORK/apk-assets" \
  -0 png -0 jpg -0 mp3 -0 mp4 -0 json \
  "$WORK"/res-flat/*.flat

echo "4/6 Compiling Java"
find "$ROOT/android/src" -name '*.java' > "$WORK/sources.txt"
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$PLATFORM" -classpath "$PLATFORM" \
  -d "$WORK/classes" @"$WORK/sources.txt"
"$DX" --dex --output="$WORK/classes.dex" "$WORK/classes"
( cd "$WORK" && zip -q -j unsigned.apk classes.dex )

echo "5/6 Aligning"
"$ZIPALIGN" -f -p 4 "$WORK/unsigned.apk" "$WORK/aligned.apk"

echo "6/6 Signing"
if [ ! -f "$KEYSTORE" ]; then
  echo "    (making a new test signing key: $KEYSTORE)"
  keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KEYSTORE_PASS" -keypass "$KEYSTORE_PASS" \
    -alias spirittown -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Spirit Town test build, O=Too Many Tabs Open" >/dev/null
fi
"$APKSIGNER" sign --ks "$KEYSTORE" --ks-pass "pass:$KEYSTORE_PASS" --ks-key-alias spirittown \
  --out "$OUT/spirit-town-pico.apk" "$WORK/aligned.apk"
"$APKSIGNER" verify --verbose "$OUT/spirit-town-pico.apk" | head -4
ls -la "$OUT/spirit-town-pico.apk"
sha256sum "$OUT/spirit-town-pico.apk" | tee "$OUT/spirit-town-pico.apk.sha256"
echo "Done: build/spirit-town-pico.apk"
