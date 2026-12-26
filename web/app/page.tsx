import Copy from "@/components/Copy";
import Playground from "@/components/Playground";
import { DEVELOPER, REPO_URL } from "@/lib/site";

export default function Home() {
  return (
    <>
      <header className="bar">
        <span className="brand">Keypatter</span>
        <nav aria-label="Page">
          <a href="#switches">Switches</a>
          <a href="#film">Film</a>
          <a href="#developer">Developer</a>
        </nav>
      </header>

      <main>
        <section className="hero">
          <Playground>
            <h1>Make your Mac sound like a mechanical keyboard</h1>
            <a className="download" href="/Keypatter.dmg" download>Download for Mac</a>
          </Playground>
        </section>

        <section className="film" id="film">
          <h2>Hear it in 34 seconds</h2>
          <video controls playsInline preload="none" poster="/poster.jpg" width={1920} height={1080}>
            <source src="/keypatter.mp4" type="video/mp4" />
          </video>
          <p>Apart from the voice, every sound is made from the switch recordings in the app.</p>
        </section>

        <section className="menu">
          <div>
            <h2>It stays in your menu bar</h2>
            <p>Switch sounds, set the volume, or turn it off before a call. It works in every app you type in, and starts with your Mac if you want it to.</p>
          </div>
          <div className="shots">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/menu.png" width={364} height={297} alt="Keypatter's menu: Key Sounds turned on, Switch, a volume slider, Launch at Login and Quit." />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/switches.png" width={334} height={472} alt="The Switch menu, listing all 13 switches with Classic Brown selected." />
          </div>
        </section>

        <section className="private">
          <h2>It hears keys, not words</h2>
          <div className="columns">
          <p>macOS will ask you to allow Input Monitoring, because Keypatter has to notice key presses in every app. It uses each key only to choose a sound. It never stores or sends what you type, and it makes no network connections.</p>
          <p>Password fields stay silent: macOS hides those keys from other apps. Everything Keypatter does happens on your Mac.</p>
          </div>
        </section>

        <section className="install" id="install">
          <h2>Install it</h2>
          <div className="steps">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/installer.webp" width={1360} height={880} loading="lazy" alt="The installer window: an arrow key points from the Keypatter icon to the Applications folder." />
          <ol>
            <li>
              <h3>Drag it in</h3>
              <p>Open the download and drag Keypatter onto the Applications folder.</p>
            </li>
            <li>
              <h3>Open it anyway</h3>
              <p>The first time, macOS says it can&rsquo;t verify Keypatter, because the app isn&rsquo;t registered with Apple. Click Done. Then in System Settings, open Privacy &amp; Security, scroll down and click Open Anyway.</p>
              <p>Or skip that check: before you open Keypatter, paste this into Terminal.</p>
              <Copy text="xattr -dr com.apple.quarantine /Applications/Keypatter.app" />
            </li>
            <li>
              <h3>Let it hear your keys</h3>
              <p>In Privacy &amp; Security, open Input Monitoring and turn on Keypatter. Then type.</p>
            </li>
          </ol>
          </div>
          <a className="download" href="/Keypatter.dmg" download>Download for Mac</a>
          <p className="needs">Free. For macOS 13 or later, on Apple silicon and Intel Macs.</p>
          {REPO_URL && <p className="needs">Prefer to build it yourself? <a href={REPO_URL}>Get the source</a>.</p>}
        </section>

        <section className="developer" id="developer">
          <h2>Made by {DEVELOPER.name}</h2>
          <ul>
            {DEVELOPER.links.map(([label, href]) => <li key={href}><a href={href} rel="me">{label}</a></li>)}
          </ul>
        </section>
      </main>

      <footer>
        <p>Keypatter is free and open source under the MIT license.</p>
        <p>Switch recordings by Thomas Lai, from <a href="https://github.com/tplai/kbsim">kbsim</a>, also MIT.</p>
      </footer>
    </>
  );
}
