#!/bin/bash
# Usage: ios/build.sh iphoneos|iphonesimulator   Makes build/<kind>/Tenfold.app
set -euo pipefail
cd "$(dirname "$0")/.."
KIND=$1; OUT=build/$KIND; APP=$OUT/Tenfold.app
if [ "$KIND" = iphoneos ]; then TARGET=arm64-apple-ios15.0; PLATFORM=iPhoneOS; else TARGET=$(uname -m)-apple-ios15.0-simulator; PLATFORM=iPhoneSimulator; fi
rm -rf "$OUT"; mkdir -p "$APP"
xcrun -sdk "$KIND" swiftc -O -swift-version 5 -parse-as-library -module-name Tenfold -target "$TARGET" ios/Tenfold.swift -o "$APP/Tenfold"
xcrun actool ios/Assets.xcassets --compile "$APP" --platform "$KIND" --minimum-deployment-target 15.0 --target-device ipad --target-device iphone --app-icon AppIcon --output-partial-info-plist "$OUT/icons.plist"
cp ios/Info.plist "$APP/Info.plist"
/usr/libexec/PlistBuddy -c "Merge $OUT/icons.plist" -c "Add :CFBundleSupportedPlatforms array" -c "Add :CFBundleSupportedPlatforms:0 string $PLATFORM" -c "Add :DTPlatformName string $KIND" "$APP/Info.plist"
plutil -convert binary1 "$APP/Info.plist"; printf 'APPL????' > "$APP/PkgInfo"
cp -R app "$APP/app"
codesign --force --sign - "$APP"
