export type Kind = "clicky" | "tactile" | "linear";
export type Switch = {
  id: string;
  name: string;
  kind: Kind;
  /** page colour, light panels, highlights, text on the page, then the text on panels and highlights */
  ground: string; cap: string; accent: string; ink: string; onCap: string; onAccent: string;
  /** a pressed key and its legend */
  glow: string; onGlow: string;
};

/** Keys light up in the page colour, or in the highlight colour where that would vanish against a black key or the page. */
const s = (id: string, name: string, kind: Kind, ground: string, cap: string, accent: string, ink: string, onCap: string, onAccent: string, useAccent = false): Switch =>
  ({ id, name, kind, ground, cap, accent, ink, onCap, onAccent, glow: useAccent ? accent : ground, onGlow: useAccent ? onAccent : ink });

export const SWITCHES: Switch[] = [
  s("mxblue", "Classic Blue", "clicky", "#2a64d3", "#f4f6fa", "#ffd34d", "#ffffff", "#1c3f8f", "#1c3f8f"),
  s("boxnavy", "Heavy Navy", "clicky", "#1d2c5e", "#dfe5f5", "#f2b64a", "#ffffff", "#1d2c5e", "#1d2c5e", true),
  s("bluealps", "Vintage Blue", "clicky", "#86aeca", "#f0ece0", "#2d4659", "#12293a", "#2d4659", "#cfe3f0"),
  s("buckling", "Vintage Spring", "clicky", "#cdc3a8", "#f2eee2", "#3f5f8a", "#2c281d", "#38342a", "#f2eee2", true),
  s("mxbrown", "Classic Brown", "tactile", "#7d4e33", "#f3e6d5", "#e8a35c", "#fff3e4", "#4a2a19", "#3a1f10"),
  s("topre", "Soft Dome", "tactile", "#a9b8a6", "#f1efe4", "#e2765a", "#1f2d22", "#3f5142", "#2b0f07"),
  s("holypanda", "Amber", "tactile", "#f3a81f", "#2b2622", "#fff4dc", "#2b2008", "#f3c46b", "#2b2622"),
  s("redink", "Smooth Red", "linear", "#c93022", "#fbeae3", "#26110f", "#ffffff", "#7c1710", "#ff8a78"),
  s("mxblack", "Classic Black", "linear", "#c9cdd2", "#33363c", "#cc3b30", "#1f2125", "#e8eaed", "#ffffff", true),
  s("blackink", "Deep Black", "linear", "#17181c", "#2c2e35", "#8f7bff", "#ffffff", "#d6d8e2", "#17181c", true),
  s("cream", "Ivory", "linear", "#efe3c4", "#fffaf0", "#4f7356", "#3a2f18", "#6d5a2c", "#fffaf0", true),
  s("alpaca", "Rose", "linear", "#f2a9b8", "#fff4f5", "#5b2a63", "#4d1527", "#a23a56", "#fbd3dc"),
  s("turquoise", "Teal", "linear", "#0d7a74", "#e9f7f3", "#ff8a6b", "#ffffff", "#0b4f52", "#4a1509"),
];

export const KINDS: { kind: Kind; about: string }[] = [
  { kind: "clicky", about: "A sharp snap on every press." },
  { kind: "tactile", about: "A rounder, softer knock." },
  { kind: "linear", about: "One clean landing, no click." },
];
