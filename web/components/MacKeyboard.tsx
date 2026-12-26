import { ARROWS, ROWS, SHIFTED, type Key } from "@/lib/keys";

const SYMBOL: Record<string, string> = { control: "⌃", option: "⌥", command: "⌘" };
const rays = (from: number, to: number) => Array.from({ length: 8 }, (_, i) => {
  const x = Math.cos((i * Math.PI) / 4), y = Math.sin((i * Math.PI) / 4);
  return `M${(x * from).toFixed(1)} ${(y * from).toFixed(1)}L${(x * to).toFixed(1)} ${(y * to).toFixed(1)}`;
}).join("");
const ring = (r: number) => `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const SPEAKER = "M-44-12h16L-8-30v60l-20-18h-16z";
/** F1 to F12, each [outlined path, filled path] around 0,0 */
const ICONS: [string, string][] = [
  [ring(12) + rays(23, 29), ""],
  [ring(16) + rays(28, 43), ""],
  ["M-44-28h38v24h-38zM8-28h36v56H8zM-44 8h38v20h-38z", ""],
  ["M-32-6a26 26 0 1 0 52 0a26 26 0 1 0-52 0M13 13L36 36", ""],
  ["M-25-4a25 25 0 0 0 50 0M0 21v19", "M-12-28a12 12 0 0 1 24 0v22a12 12 0 0 1-24 0z"],
  ["", "M-10-34a35 35 0 1 0 44 44a30 30 0 0 1-44-44z"],
  ["", "M-4-24v48L-40 0zM36-24v48L0 0z"],
  ["", "M-40-24v48L-4 0zM8-24h9v48H8zM27-24h9v48h-9z"],
  ["", "M-36-24v48L0 0zM4-24v48L40 0z"],
  ["", SPEAKER],
  ["M6-14a20 20 0 0 1 0 28", SPEAKER],
  ["M6-14a20 20 0 0 1 0 28M19-26a37 37 0 0 1 0 52", SPEAKER],
];
const Icon = ({ d: [line, solid] }: { d: [string, string] }) => (
  <svg viewBox="-50 -50 100 100"><path d={line} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" /><path d={solid} fill="currentColor" /></svg>
);

function Legend({ code, legend }: { code: string; legend: string }) {
  if (/^F\d/.test(code)) return <><Icon d={ICONS[+code.slice(1) - 1]} /><small>{legend}</small></>;
  if (code === "TouchID") return <i />;
  if (code === "Fn") return <><b>fn</b><Icon d={[ring(38) + "M-38 0h76M0-38c-22 22-22 54 0 76c22-22 22-54 0-76", ""]} /></>;
  if (SYMBOL[legend]) return <><b>{SYMBOL[legend]}</b><small>{legend}</small></>;
  if (SHIFTED[legend]) return <><span>{SHIFTED[legend]}</span><span>{legend}</span></>;
  return legend;
}

function look(code: string, legend: string) {
  if (/^F\d/.test(code)) return "fkey";
  if (code === "Fn" || SYMBOL[legend]) return code.endsWith("Right") ? "mod right" : "mod";
  if (code.startsWith("Arrow")) return "arrow";
  if (SHIFTED[legend]) return "pair";
  if (legend.length > 1) return ["Backspace", "Enter", "ShiftRight"].includes(code) ? "word right" : "word";
  return code === "KeyF" || code === "KeyJ" ? "bump" : "";
}

export default function MacKeyboard({ down, press }: { down: ReadonlySet<string>; press: (code: string, isDown: boolean) => void }) {
  const key = ([code, legend, width]: Key) => (
    <span
      key={code} className={`key ${look(code, legend)}`} data-code={code} data-down={down.has(code) || undefined} style={{ "--w": width } as React.CSSProperties}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); press(code, true); }}
      onPointerUp={() => press(code, false)} onPointerCancel={() => press(code, false)}
    >
      <span className="top"><Legend code={code} legend={legend} /></span>
    </span>
  );
  return (
    <div className="base" aria-hidden="true">
      <div className="deck">
        <div className="well">
          {ROWS.map((row, r) => (
            <div className="row" key={r}>
              {row.map(key)}
              {r === ROWS.length - 1 && <div className="arrows">{ARROWS.map(key)}</div>}
            </div>
          ))}
        </div>
        <div className="trackpad" />
      </div>
    </div>
  );
}
