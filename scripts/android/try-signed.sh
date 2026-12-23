#!/usr/bin/env bash
# On a running emulator: the version before installs, opens, and the new one installs over it with the same key.
set -euo pipefail
P=io.github.aboalhussn.qaquo
adb install old.apk; adb shell am start -W -n $P/.MainActivity; sleep 20
adb install -r android/download/qaquo.apk; adb shell am start -W -n $P/.MainActivity; sleep 40
adb shell pidof $P; adb shell dumpsys package $P | grep -E 'versionName|versionCode|flags=' | head -4
adb logcat -d | grep -E 'FATAL|AndroidRuntime.*Exception' && exit 1
for i in 1 2 3 4 5 6; do adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1 && adb shell cat /sdcard/u.xml | grep -o 'العب وحدك' && { echo "GAME SCREEN IS OPEN"; exit 0; }; sleep 8; done
echo "the first screen was not found"; exit 1
