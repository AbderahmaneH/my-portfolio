"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { isTodo } from "@/content/site";

/** how long the "Copied" confirmation stays, ms */
const COPIED_FOR = 2200;

/** Renders a value, or a clearly marked placeholder when it still reads "TODO: …". */
export function Fill({ v }: { v: string }) {
  if (!isTodo(v)) return <>{v}</>;
  return <mark className="todo">{v.replace(/^TODO:\s*/, "")}</mark>;
}

/** Splits text into per-character spans for the drop/rise animations.
    Each letter carries --t (0 → 1 along the text) so CSS can blend colours across it. */
export function Chars({ text, className }: { text: string; className?: string }) {
  const total = Math.max(1, text.replace(/ /g, "").length - 1);
  let n = 0;
  return (
    <span className={className} aria-hidden="true">
      {text.split(" ").map((w, wi, arr) => (
        <span key={wi} className="word">
          {[...w].map((c, i) => (
            <span key={i} className="char" style={{ "--t": (n++ / total).toFixed(3) } as CSSProperties}>
              {c}
            </span>
          ))}
          {wi < arr.length - 1 ? <span className="char space"> </span> : null}
        </span>
      ))}
    </span>
  );
}

/** Splits a sentence into words so the scroll can light them one by one. */
export function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((w, i, arr) => (
        <span key={i}>
          <span className="w">{w}</span>
          {i < arr.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

/** Algiers local time, ticking. */
export function Clock() {
  const [t, setT] = useState("");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Africa/Algiers" });
    const tick = () => setT(f.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <span suppressHydrationWarning>{t || "--:--:--"}</span>;
}

/** The email address, large. A click copies it and says so; if the clipboard is not
    available (or the visitor opens it in a new tab) it is still an ordinary mailto link. */
export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), COPIED_FOR);
    return () => window.clearTimeout(id);
  }, [copied]);
  return (
    <>
      <a
        className="mail"
        href={`mailto:${email}`}
        data-copied={copied || undefined}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !navigator.clipboard) return;
          e.preventDefault();
          navigator.clipboard.writeText(email).then(
            () => setCopied(true),
            () => {
              window.location.href = `mailto:${email}`;
            },
          );
        }}
      >
        <span className="mail__addr">{email}</span>
        <span className="mail__hint" aria-hidden="true">
          <span className="mail__hint-a">Click to copy</span>
          <span className="mail__hint-b">
            <svg className="mail__check" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 8.5 3.2 3.2L13 5" />
            </svg>
            Copied
          </span>
        </span>
      </a>
      <span className="sr-only" role="status">
        {copied ? "Email address copied to the clipboard" : ""}
      </span>
    </>
  );
}
