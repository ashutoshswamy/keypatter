"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import MacKeyboard from "@/components/MacKeyboard";
import { load, play } from "@/lib/audio";
import { KINDS, SWITCHES, type Switch } from "@/lib/switches";

const FROM_CHAR: Record<string, string> = { " ": "Space", "-": "Minus", "=": "Equal", ",": "Comma", ".": "Period", "/": "Slash", ";": "Semicolon", "'": "Quote" };
const codeForChar = (c: string) => FROM_CHAR[c] ?? (/[a-z]/i.test(c) ? `Key${c.toUpperCase()}` : /\d/.test(c) ? `Digit${c}` : "KeyF");

function paint(s: Switch) {
  const root = document.documentElement.style;
  for (const k of ["ground", "cap", "accent", "ink", "glow"] as const) root.setProperty(`--${k}`, s[k]);
  root.setProperty("--on-cap", s.onCap);
  root.setProperty("--on-glow", s.onGlow);
  root.setProperty("--on-accent", s.onAccent);
}

/** A MacBook you can type on, then the switches to try. `children` sit on its screen. */
export default function Playground({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState(SWITCHES[0]);
  const [down, setDown] = useState<ReadonlySet<string>>(new Set());
  const id = useRef(current.id);
  const field = useRef<HTMLInputElement>(null);

  const press = (code: string, isDown: boolean) => {
    void play(id.current, code, isDown);
    setDown((prev) => {
      const next = new Set(prev);
      if (isDown) next.add(code);
      else next.delete(code);
      return next;
    });
  };

  useEffect(() => {
    void load(id.current).catch(() => {});
    if (matchMedia("(pointer: fine)").matches && scrollY < 80) field.current?.focus({ preventScroll: true });
    const real = (e: KeyboardEvent) => e.code && e.code !== "Unidentified";
    const onDown = (e: KeyboardEvent) => { if (!e.repeat && real(e)) press(e.code, true); };
    const onUp = (e: KeyboardEvent) => {
      if (!real(e)) return;
      press(e.code, false);
      if (e.key === "Meta") setDown(new Set()); // macOS sends no key-up for keys held with command
    };
    const clear = () => setDown(new Set());
    addEventListener("keydown", onDown);
    addEventListener("keyup", onUp);
    addEventListener("blur", clear);
    return () => {
      removeEventListener("keydown", onDown);
      removeEventListener("keyup", onUp);
      removeEventListener("blur", clear);
    };
  }, []);

  const pick = (next: Switch, from: Element) => {
    if (next.id === id.current) return;
    id.current = next.id;
    void play(next.id, "Space", true);
    setTimeout(() => void play(next.id, "Space", false), 110);
    const apply = () => { paint(next); flushSync(() => setCurrent(next)); };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    // the new colour floods out of the switch you picked
    const box = from.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    void document.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 520, easing: "cubic-bezier(.3,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
      );
    }).catch(() => {});
  };

  return (
    <>
      <div className="mac">
        <div className="lid"><div className="glass">
        {children}
        <div className="try">
        <label className="visually-hidden" htmlFor="type">Type here to hear {current.name}</label>
        <input
          id="type" ref={field} className="type" placeholder="Type something" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} maxLength={60}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.value = ""; }}
          onBeforeInput={(e) => {
            // touch keyboards don't say which key was pressed, so work it out from the text
            const { data } = e.nativeEvent as InputEvent;
            if (data && matchMedia("(pointer: coarse)").matches) {
              const code = codeForChar(data.at(-1)!);
              press(code, true);
              setTimeout(() => press(code, false), 90);
            }
          }}
        />
        </div>
        </div></div>
        <MacKeyboard down={down} press={press} />
      </div>

      <fieldset className="picker" id="switches">
        <legend><h2>Pick a switch</h2></legend>
        <div className="kinds">
          {KINDS.map(({ kind, about }) => (
            <div key={kind} className={`kind ${kind}`} role="group" aria-labelledby={`kind-${kind}`}>
              <h3 id={`kind-${kind}`}>{kind}</h3>
              <p>{about}</p>
              <div className="tiles">
                {SWITCHES.filter((s) => s.kind === kind).map((s) => (
                  <label key={s.id} className="tile" style={{ background: s.ground, color: s.ink }} onPointerEnter={() => void load(s.id).catch(() => {})}>
                    <input type="radio" name="switch" checked={s.id === current.id} onChange={(e) => pick(s, e.currentTarget.parentElement!)} />
                    {/* eslint-disable @next/next/no-img-element */}
                    <img className="up" src={`/switches/${s.id}.webp`} width={360} height={360} alt="" loading="lazy" />
                    <img className="pressed" src={`/switches/${s.id}-down.webp`} width={360} height={360} alt="" loading="lazy" />
                    {/* eslint-enable @next/next/no-img-element */}
                    <span>{s.name}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </fieldset>
    </>
  );
}
