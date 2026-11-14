"use client";

import { useEffect, useState } from "react";

declare global {
  interface Window {
    __fieldReady?: boolean;
  }
}

/* The points that spell my name at the top of the page will spell the visitor's here.
   The text goes to the latent field as an event; nothing is stored or sent. */
export default function SkyWriter() {
  const [ok, setOk] = useState(false);
  const [text, setText] = useState("");

  // only offered when the WebGL field is actually running
  useEffect(() => {
    if (window.__fieldReady) return setOk(true);
    const on = () => setOk(true);
    window.addEventListener("latent:ready", on, { once: true });
    return () => window.removeEventListener("latent:ready", on);
  }, []);

  useEffect(() => {
    const t = text.trim();
    const id = window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent("field:write", { detail: { text: t } }));
      document.getElementById("contact")?.classList.toggle("is-writing", t.length > 0);
    }, 180);
    return () => window.clearTimeout(id);
  }, [text]);

  // scrolling back up hands the sky back
  useEffect(() => {
    const el = document.getElementById("contact");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => !e.isIntersecting && setText(""), { threshold: 0.15 });
    io.observe(el);
    return () => {
      io.disconnect();
      el.classList.remove("is-writing");
      window.dispatchEvent(new CustomEvent("field:write", { detail: { text: "" } }));
    };
  }, []);

  if (!ok) return null;
  return (
    <div className="sky">
      <label htmlFor="sky-input">Before you go, write your name in the sky</label>
      <div className="sky__field">
        <input
          id="sky-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={16}
          placeholder="Your name, in any alphabet"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
        {text && (
          <button type="button" onClick={() => setText("")} aria-label="Clear the name">
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
