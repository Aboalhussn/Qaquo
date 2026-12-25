#!/usr/bin/env bash
# Builds the Android app without Gradle. The APK comes out UNSIGNED: sign it with apksigner afterwards.
#   scripts/android/build.sh <www dir> <version name> <version code> <out.apk> [--debuggable]
set -euo pipefail

die() { echo "build.sh: $*" >&2; exit 1; }
[[ $# -eq 4 || ( $# -eq 5 && $5 == --debuggable ) ]] || die 'usage: build.sh <www dir> <version name> <version code> <out.apk> [--debuggable]'
www=$1 name=$2 code=$3 out=$4 debug=()
[[ $# -eq 5 ]] && debug=(--debug-mode)
[[ -f $www/index.html ]] || die "no index.html in $www"
[[ $code =~ ^[1-9][0-9]*$ ]] || die "version code must be a whole number: $code"
[[ -n ${ANDROID_HOME:-} ]] || die 'ANDROID_HOME is not set'

app=$(cd "$(dirname "${BASH_SOURCE[0]}")/../../android" && pwd)
jar=$ANDROID_HOME/platforms/android-35/android.jar
[[ -f $jar ]] || die "missing $jar"
bt=
while IFS= read -r d; do [[ -x $d/aapt2 && -f $d/d8 && -x $d/zipalign ]] && bt=$d; done \
  < <(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d \( -name '35.*' -o -name '36.*' \) ! -name '*-*' | sort -V)
[[ -n $bt ]] || die 'no build-tools 35.x or 36.x'
echo "build-tools ${bt##*/}"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{gen,classes,dex,assets/www} "$(dirname "$out")"
cp -R "$www/." "$tmp/assets/www/"

"$bt/aapt2" compile --dir "$app/res" -o "$tmp/res.zip"
"$bt/aapt2" link -o "$tmp/app.apk" -I "$jar" --manifest "$app/AndroidManifest.xml" --java "$tmp/gen" -A "$tmp/assets" \
  --min-sdk-version 26 --target-sdk-version 35 --version-code "$code" --version-name "$name" ${debug[@]+"${debug[@]}"} "$tmp/res.zip"

# --release 8 would hide Android's own classes, so: Java 8 source against android.jar. The stubs let javac compile lambdas.
boot=$jar
[[ -f $bt/core-lambda-stubs.jar ]] && boot+=:$bt/core-lambda-stubs.jar
find "$app/java" "$tmp/gen" -name '*.java' -print0 | xargs -0 javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$boot" -d "$tmp/classes"
jar --create --file "$tmp/classes.jar" -C "$tmp/classes" .
"$bt/d8" --release --min-api 26 --lib "$jar" --output "$tmp/dex" "$tmp/classes.jar"

jar --update --file "$tmp/app.apk" --no-manifest -C "$tmp/dex" classes.dex
rm -f "$out"
"$bt/zipalign" -f -p 4 "$tmp/app.apk" "$out"
"$bt/zipalign" -c -p 4 "$out"
echo "unsigned: $out"
