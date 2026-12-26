"use client";

import { useState } from "react";

export default function Copy({ text }: { text: string }) {
  const [state, setState] = useState("Copy");
  const show = (s: string) => { setState(s); setTimeout(() => setState("Copy"), 1600); };
  return (
    <div className="command">
      <code>{text}</code>
      <button type="button" aria-live="polite" onClick={() => navigator.clipboard.writeText(text).then(() => show("Copied"), () => show("Select to copy"))}>{state}</button>
    </div>
  );
}
