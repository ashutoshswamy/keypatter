#!/bin/sh
# ./build.sh      builds Keypatter.app, installs it to /Applications and (re)starts it
# ./build.sh dmg  makes the installer the website offers, for Apple silicon and Intel Macs
set -e
export MACOSX_DEPLOYMENT_TARGET=13.0 # launch at login needs it
cd "$(dirname "$0")"
# Every linked library needs its license notice in the app.
for lib in $(cargo tree -e normal --prefix none | awk '$1 != "keypatter" {print $1}' | sort -u); do
    grep -qw -- "$lib" THIRD-PARTY-NOTICES.txt || { echo "Add $lib to THIRD-PARTY-NOTICES.txt"; exit 1; }
done
if [ "$1" = dmg ]; then
    export RUSTFLAGS="--remap-path-prefix=$HOME=~" # keep this Mac's username out of the app
    rustup target add aarch64-apple-darwin x86_64-apple-darwin
    cargo build --release --target aarch64-apple-darwin --target x86_64-apple-darwin
    bin=target/keypatter-universal
    lipo -create -output "$bin" target/aarch64-apple-darwin/release/keypatter target/x86_64-apple-darwin/release/keypatter
else
    cargo build --release
    bin=target/release/keypatter
fi
app=target/Keypatter.app # staged here so a failed build never touches the installed copy
rm -rf "$app"
mkdir -p "$app"/Contents/MacOS "$app"/Contents/Resources
cp AppIcon.icns "$app"/Contents/Resources/ # made from icon.svg
cp LICENSE sounds/*.md THIRD-PARTY-NOTICES.txt "$app"/Contents/Resources/
cp "$(rustc --print sysroot)/share/doc/rust/COPYRIGHT-library.html" "$app"/Contents/Resources/RUST-STD-NOTICES.html
cp "$bin" "$app"/Contents/MacOS/keypatter
cat > "$app"/Contents/Info.plist <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Keypatter</string>
<key>CFBundleIdentifier</key><string>local.keypatter</string>
<key>CFBundleExecutable</key><string>keypatter</string>
<key>CFBundleIconFile</key><string>AppIcon</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.1.0</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>LSUIElement</key><true/>
</dict></plist>
P
if [ "$1" = dmg ]; then
    # Ad-hoc, because a development certificate would publish its owner's email address.
    # To drop the "Apple could not verify" warning, sign with a Developer ID certificate here and notarize the DMG.
    codesign --force --sign - "$app"
    root=target/dmg
    rm -rf "$root" && mkdir "$root"
    mv "$app" "$root"/
    # dmgbuild lays out the window (dmg/settings.py) without having to script Finder
    [ -x target/dmgbuild/bin/dmgbuild ] || { python3 -m venv target/dmgbuild && target/dmgbuild/bin/pip install -q dmgbuild==1.6.5; }
    target/dmgbuild/bin/dmgbuild -s dmg/settings.py Keypatter web/public/Keypatter.dmg >/dev/null
    echo "Made web/public/Keypatter.dmg"
    exit
fi

# A real identity keeps the Input Monitoring grant across rebuilds; ad-hoc ("-") loses it.
id=$(security find-identity -v -p codesigning | awk '/1\)/{print $2}')
codesign --force --sign "${id:--}" "$app"

pkill -x keypatter && sleep 1 || true
rm -rf /Applications/Keypatter.app
mv "$app" /Applications/
open /Applications/Keypatter.app
echo "Installed /Applications/Keypatter.app"
