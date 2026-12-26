# Keypatter

![A MacBook keyboard with a few keys lit orange, and the words "This is Keypatter" on the screen](docs/keypatter.jpg)

Makes any Mac keyboard sound like a mechanical one. Keypatter is a small menu bar app, written in Rust, that plays a real switch recording each time you press or release a key.

- 13 switches: clicky, tactile and linear
- Separate press and release sounds, which vary by keyboard row, with their own sounds for space, return and delete on most switches
- Volume slider, on/off toggle and launch at login
- Free and open source

[Watch the launch film](web/public/keypatter.mp4) (34 seconds, with sound). Apart from the AI-generated voiceover, every sound is made from the recordings in this app.

## Install

Keypatter needs macOS 13 or later and runs on Apple silicon and Intel Macs.

1. Download [Keypatter.dmg](https://github.com/ashutoshswamy/keypatter/releases/latest/download/Keypatter.dmg), open it and drag Keypatter onto the Applications folder.
2. Open Keypatter. The first time, macOS says it can't verify the app, because it isn't notarized by Apple. Click **Done**, then go to **System Settings → Privacy & Security**, scroll down and click **Open Anyway**.

   Or skip that check: before you open Keypatter, run this in Terminal. It removes the "downloaded from the internet" mark from this one app, so only do it if you trust where you got it.

   ```sh
   xattr -dr com.apple.quarantine /Applications/Keypatter.app
   ```
3. In **Privacy & Security → Input Monitoring**, turn on **Keypatter**.

After you install a newer version, macOS may forget the Input Monitoring permission. If typing is silent, remove Keypatter from that list and add it again.

### Build it yourself

You need [Rust](https://rustup.rs) 1.85 or later and Xcode's command line tools (`xcode-select --install`).

- `./build.sh` builds the app, installs it to `/Applications/Keypatter.app` and opens it.
- `./build.sh dmg` makes the installer, `web/public/Keypatter.dmg`. Its window is designed in [dmg/](dmg/).

## Use

Click the keyboard icon in the menu bar to pick a switch, change the volume or turn sounds off.

![Keypatter's menu with sounds turned on and a volume slider, next to the list of 13 switches](docs/menu.png)

**No sound?**

- Check that Keypatter is on in Input Monitoring, then quit and reopen it.
- Password fields are always silent, because macOS hides those keys from other apps.
- If you built it without a code signing certificate, macOS forgets the permission after each rebuild. Remove Keypatter from the Input Monitoring list and add it again.

## Privacy

macOS asks for Input Monitoring because Keypatter has to notice key presses in every app. It uses the key code only to choose a sound. It doesn't store or send what you type, and it makes no network connections. The code that handles keys is `on_event` in [src/main.rs](src/main.rs).

## Website

On the website you can try every switch by typing. To run it: `cd web && npm install && npm run dev`.

![The website: a MacBook with the headline on its screen, a field to type in and a playable keyboard](docs/website.png)

## Development

`cargo test` checks that every key has a sound. Switches are listed in [src/sound.rs](src/sound.rs), which also describes the format of the files in `sounds/`.

If you add a library, add its license to [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt). `build.sh` stops if one is missing.

## Developer

Made by [Ashutosh Swamy](https://ashutoshswamy.in) ([GitHub](https://github.com/ashutoshswamy), [LinkedIn](https://www.linkedin.com/in/ashutoshswamy/)).

## License

Keypatter's code is under the [MIT license](LICENSE). The recordings come from [kbsim](https://github.com/tplai/kbsim) by Thomas Lai, also MIT: see [sounds/CREDITS.md](sounds/CREDITS.md).
