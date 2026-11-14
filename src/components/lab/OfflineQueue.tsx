"use client";

import { useEffect, useRef, useState } from "react";
import { Demo, type DemoProps } from "./kit";

/* Offline-first in miniature: every write is saved on the phone at once, gets its id
   there, and waits in an ordered queue. The queue only drains while there is signal,
   one write at a time, and the push that follows carries the id and nothing else. */

type State = "queued" | "sending" | "synced";
type W = { id: string; kind: string; state: State };
const KINDS = ["Visit note", "Photo", "Payment"];

const newId = () => {
  const b = new Uint8Array(2);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
};

export default function OfflineQueue({ embedded }: DemoProps) {
  const [online, setOnline] = useState(true);
  const [writes, setWrites] = useState<W[]>([]);
  const [push, setPush] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const script = useRef<number[]>([]);

  const add = (kind: string) =>
    setWrites((ws) => {
      const next = [...ws, { id: newId(), kind, state: "queued" as State }];
      // keep the lists short: the oldest synced rows scroll away first
      while (next.length > 7 && next[0].state === "synced") next.shift();
      return next.slice(-9);
    });
  const signal = (on: boolean) => {
    setOnline(on);
    if (!on) setWrites((ws) => ws.map((w) => (w.state === "sending" ? { ...w, state: "queued" } : w)));
  };
  const stopScript = () => {
    touched.current = true;
    script.current.forEach((t) => window.clearTimeout(t));
    script.current = [];
  };

  // drain: strictly in order, only while online
  useEffect(() => {
    if (!online) return;
    const head = writes.find((w) => w.state !== "synced");
    if (!head) return;
    const to = head.state === "queued" ? "sending" : "synced";
    const t = window.setTimeout(
      () => {
        setWrites((ws) => ws.map((w) => (w.id === head.id ? { ...w, state: to } : w)));
        if (to === "synced") setPush(head.id);
      },
      to === "sending" ? 260 : 720,
    );
    return () => window.clearTimeout(t);
  }, [online, writes]);

  // the first time it scrolls into view, it shows itself once: lose signal, work, reconnect
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || touched.current) return;
        io.disconnect();
        const at = (ms: number, f: () => void) => script.current.push(window.setTimeout(() => !touched.current && f(), ms));
        at(700, () => signal(false));
        at(1500, () => add(KINDS[0]));
        at(2300, () => add(KINDS[1]));
        at(3100, () => add(KINDS[2]));
        at(4700, () => signal(true));
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      script.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const queue = writes.filter((w) => w.state !== "synced");
  const server = writes.filter((w) => w.state === "synced");
  const sending = online && queue.some((w) => w.state === "sending");

  return (
    <Demo
      slug="yantic-pro"
      from="Yantic Pro"
      claim="The job site has no signal. The app keeps working."
      embedded={embedded}
      stage={
        <div ref={root} className="oq" data-online={online || undefined} onPointerDown={stopScript} onKeyDown={stopScript}>
          <section className="oq__col" aria-label="Installer's phone">
            <header>
              <span>Installer&rsquo;s phone</span>
              <button type="button" role="switch" aria-checked={online} className="oq__signal" onClick={() => signal(!online)}>
                <span className="oq__bars" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                {online ? "Online" : "No signal"}
              </button>
            </header>
            <div className="oq__actions">
              {KINDS.map((k) => (
                <button key={k} type="button" className="chipbtn" onClick={() => add(k)}>
                  + {k}
                </button>
              ))}
            </div>
            <ul className="oq__rows">
              {writes.length === 0 && <li className="oq__empty">Add something. It saves here first.</li>}
              {writes
                .slice(-5)
                .reverse()
                .map((w) => (
                  <li key={w.id} data-state={w.state}>
                    <span>{w.kind}</span>
                    <i>{w.state === "synced" ? "synced" : "on device"}</i>
                  </li>
                ))}
            </ul>
          </section>

          <section className="oq__col oq__col--queue" aria-label="Write queue">
            <header>
              <span>Write queue</span>
              <b>{queue.length}</b>
            </header>
            <ol className="oq__queue">
              {queue.length === 0 && <li className="oq__empty">Empty</li>}
              {queue.map((w, i) => (
                <li key={w.id} data-state={w.state}>
                  <span>{i + 1}</span>
                  {w.kind}
                  <code>{w.id}</code>
                </li>
              ))}
            </ol>
            <span className="oq__wire" data-flow={sending || undefined} aria-hidden="true">
              <i />
            </span>
          </section>

          <section className="oq__col" aria-label="Server">
            <header>
              <span>Postgres · RLS</span>
              <b>{server.length}</b>
            </header>
            <ul className="oq__rows oq__rows--server">
              {server.length === 0 && <li className="oq__empty">{online ? "No rows yet" : "Unreachable"}</li>}
              {server
                .slice(-5)
                .reverse()
                .map((w) => (
                  <li key={w.id} data-state="synced">
                    <span>{w.kind}</span>
                    <code>{w.id}</code>
                  </li>
                ))}
            </ul>
            <p className="oq__push" key={push ?? "none"} data-on={push ? true : undefined}>
              {push ? (
                <>
                  push → <code>{`{ id: "${push}" }`}</code>
                </>
              ) : (
                "push carries an id, nothing else"
              )}
            </p>
          </section>
        </div>
      }
    >
      <p>
        Cut the signal, then add a note, a photo, a payment. Each one is saved on the phone immediately and gets its id there. Nothing is lost and nothing waits on the network.
      </p>
      <p>
        Bring the signal back and the queue drains in the order the work happened. The notification that follows carries only an id, so no client data travels through a push
        service.
      </p>
      <p className="demo__fine">A miniature of the pattern, not the app&rsquo;s code. The real queue carries photos too.</p>
    </Demo>
  );
}
