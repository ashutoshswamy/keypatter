/** [KeyboardEvent.code, legend, width in key units] */
export type Key = [code: string, legend: string, width: number];
const letters = (row: string): Key[] => [...row].map((l) => [`Key${l}`, l, 1]);

/** US MacBook layout, 14.5 units wide. The arrows are set apart because they are half height. */
export const ROWS: Key[][] = [
  [["Escape", "esc", 1.5], ...Array.from({ length: 12 }, (_, i): Key => [`F${i + 1}`, `F${i + 1}`, 1]), ["TouchID", "touch id", 1]],
  [["Backquote", "`", 1], ...[..."1234567890"].map((d): Key => [`Digit${d}`, d, 1]), ["Minus", "-", 1], ["Equal", "=", 1], ["Backspace", "delete", 1.5]],
  [["Tab", "tab", 1.5], ...letters("QWERTYUIOP"), ["BracketLeft", "[", 1], ["BracketRight", "]", 1], ["Backslash", "\\", 1]],
  [["CapsLock", "caps lock", 1.75], ...letters("ASDFGHJKL"), ["Semicolon", ";", 1], ["Quote", "'", 1], ["Enter", "return", 1.75]],
  [["ShiftLeft", "shift", 2.25], ...letters("ZXCVBNM"), ["Comma", ",", 1], ["Period", ".", 1], ["Slash", "/", 1], ["ShiftRight", "shift", 2.25]],
  [["Fn", "fn", 1], ["ControlLeft", "control", 1], ["AltLeft", "option", 1], ["MetaLeft", "command", 1.25], ["Space", "", 5], ["MetaRight", "command", 1.25], ["AltRight", "option", 1]],
];
export const ARROWS: Key[] = [["ArrowUp", "▲", 1], ["ArrowLeft", "◀", 1], ["ArrowDown", "▼", 1], ["ArrowRight", "▶", 1]];

/** Characters printed above the main one. */
export const SHIFTED: Record<string, string> = { "`": "~", 1: "!", 2: "@", 3: "#", 4: "$", 5: "%", 6: "^", 7: "&", 8: "*", 9: "(", 0: ")", "-": "_", "=": "+", "[": "{", "]": "}", "\\": "|", ";": ":", "'": '"', ",": "<", ".": ">", "/": "?" };

// the function row sounds like the number row below it
const rowOf = new Map(ROWS.flatMap((row, r) => row.map(([code]) => [code, Math.max(0, r - 1)] as const)));

/** Which clip of a .pcm file a key plays. Same layout as `index()` in the app's src/sound.rs. */
export function clipFor(code: string, down: boolean) {
  const special = { Space: 5, Enter: 6, NumpadEnter: 6, Backspace: 7, Delete: 7 }[code];
  if (special) return special + (down ? 0 : 4);
  if (!down) return 8;
  if (code === "ArrowUp") return 3;
  if (code.startsWith("Arrow")) return 4;
  return rowOf.get(code) ?? 0;
}
