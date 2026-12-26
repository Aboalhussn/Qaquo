#!/usr/bin/env bash
# On a running emulator: the version before installs, opens, and the new one installs over it with the same key.
set -euo pipefail
P=io.github.aboalhussn.qaquo
adb install old.apk; adb shell am start -W -n $P/.MainActivity; sleep 20
adb install -r android/download/qaquo.apk; adb shell am start -W -n $P/.MainActivity; sleep 40
adb shell pidof $P; adb shell dumpsys package $P | grep -E 'versionName|versionCode|flags=' | head -4
adb logcat -d | grep -E 'FATAL|AndroidRuntime.*Exception' && exit 1
# The first screen (sideways) has the three big pictures: paint on violet, war on red, race on green. (uiautomator can't read a page that never stops moving.)
share() { convert s.png -resize 25% -fill black -fuzz 4% +opaque "$1" -fill white -opaque "$1" -format '%[fx:int(1000*mean)]' info:; }
for i in $(seq 8); do
  adb exec-out screencap -p > s.png; v=$(share '#5a35fe') r=$(share '#d63926') g=$(share '#0a8a7a'); echo "parts of 1000: violet $v red $r green $g"
  [ "$v" -gt 12 ] && [ "$r" -gt 12 ] && [ "$g" -gt 12 ] && { echo "GAME SCREEN IS OPEN"; exit 0; }
  sleep 10
done
echo "the first screen was not found"; exit 1
