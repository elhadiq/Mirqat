#!/usr/bin/env bash
# بناء APK دون Android Studio (لينكس/أوبونتو).
# يحتاج: sudo apt-get install -y openjdk-21-jdk-headless aapt zipalign apksigner dalvik-exchange android-sdk-platform-23
# الاستعمال: python3 ../build.py && ./build-apk.sh      ← الناتج: build/mirqat.apk
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$PWD"; APP="$ROOT/app/src/main"; OUT="$ROOT/build"
PLATFORM_JAR="${PLATFORM_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
KEYSTORE="${KEYSTORE:-$ROOT/debug.keystore}"
[ -f "$APP/assets/www/index.html" ] || { echo "شغّل python3 ../build.py أولا"; exit 1; }
rm -rf "$OUT"; mkdir -p "$OUT/res" "$OUT/gen" "$OUT/classes" "$OUT/dex"
aapt2 compile --dir "$APP/res" -o "$OUT/res/res.zip"
aapt2 link -o "$OUT/base.apk" -I "$PLATFORM_JAR" --manifest "$APP/AndroidManifest.xml" \
  --java "$OUT/gen" -A "$APP/assets" --min-sdk-version 21 --target-sdk-version 34 "$OUT/res/res.zip"
find "$APP/java" "$OUT/gen" -name '*.java' > "$OUT/sources.txt"
javac --release 8 -nowarn -encoding UTF-8 -cp "$PLATFORM_JAR" -d "$OUT/classes" @"$OUT/sources.txt"
dalvik-exchange --dex --min-sdk-version=21 --output="$OUT/dex/classes.dex" "$OUT/classes"
cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT/dex" && zip -q "$OUT/unsigned.apk" classes.dex)
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android -alias androiddebugkey \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US" >/dev/null 2>&1
fi
apksigner sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android --out "$OUT/mirqat.apk" "$OUT/aligned.apk"
apksigner verify "$OUT/mirqat.apk" && ls -la "$OUT/mirqat.apk"
