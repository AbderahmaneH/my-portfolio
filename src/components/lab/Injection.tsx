"use client";

import { useEffect, useRef, useState } from "react";
import { Demo, type DemoProps } from "./kit";

/* A login form in front of three made-up users and a tiny query matcher that
   understands the same operators MongoDB does. In vulnerable mode the body goes
   straight into the query; in secured mode anything that isn't a string is refused. */

type Doc = { username: string; password: string; role: string };
const USERS: Doc[] = [
  { username: "admin", password: "Zr!9-kasbah", role: "admin" },
  { username: "amina", password: "tipaza-2024", role: "user" },
  { username: "yacine", password: "couscous#7", role: "user" },
];

const PAYLOADS = [
  { label: "A wrong guess", value: "password123" },
  { label: '{"$ne": null}', value: '{"$ne": null}' },
  { label: '{"$gt": ""}', value: '{"$gt": ""}' },
  { label: '{"$regex": "^Z"}', value: '{"$regex": "^Z"}' },
  { label: "The real password", value: "Zr!9-kasbah" },
];

type Val = string | Record<string, unknown>;

/** Text that looks like a JSON object is sent as one, exactly as a JSON body would be. */
function parse(raw: string): Val {
  const t = raw.trim();
  if (t.startsWith("{")) {
    try {
      const v = JSON.parse(t);
      if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
    } catch {}
  }
  return raw;
}

function test(field: string, cond: Val): boolean {
  if (typeof cond === "string") return field === cond;
  return Object.entries(cond).every(([op, v]) => {
    switch (op) {
      case "$ne":
        return field !== v;
      case "$eq":
        return field === v;
      case "$gt":
        return typeof v === "string" && field > v;
      case "$gte":
        return typeof v === "string" && field >= v;
      case "$lt":
        return typeof v === "string" && field < v;
      case "$in":
        return Array.isArray(v) && v.includes(field);
      case "$nin":
        return Array.isArray(v) && !v.includes(field);
      case "$exists":
        return Boolean(v);
      case "$regex":
        try {
          return typeof v === "string" && v.length < 40 && new RegExp(v).test(field);
        } catch {
          return false;
        }
      default:
        return false;
    }
  });
}

type Result = { status: 200 | 400 | 401; text: string; hit: number };

function run(secured: boolean, username: Val, password: Val): Result {
  if (secured && (typeof username !== "string" || typeof password !== "string"))
    return { status: 400, text: "Rejected before the database: username and password must be strings.", hit: -1 };
  const hit = USERS.findIndex((u) => test(u.username, username) && test(u.password, password));
  if (hit < 0) return { status: 401, text: "Invalid credentials.", hit };
  return { status: 200, text: `Welcome, ${USERS[hit].username}. Signed in with the role "${USERS[hit].role}".`, hit };
}

const show = (v: Val) => JSON.stringify(v);

export default function Injection({ embedded }: DemoProps) {
  const [secured, setSecured] = useState(false);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState<{ u: Val; p: Val; secured: boolean; res: Result } | null>(null);
  // -1 idle · 0..2 scanning that document · 3 done
  const [scan, setScan] = useState(-1);
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);

  const send = (pw = password, sec = secured) => {
    clear();
    const u = parse(username);
    const p = parse(pw);
    const res = run(sec, u, p);
    setSent({ u, p, secured: sec, res });
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches || res.status === 400;
    if (quick) return setScan(3);
    const last = res.hit >= 0 ? res.hit : USERS.length - 1;
    setScan(0);
    for (let i = 1; i <= last; i++) timers.current.push(window.setTimeout(() => setScan(i), i * 380));
    timers.current.push(window.setTimeout(() => setScan(3), (last + 1) * 380));
  };

  const done = scan === 3 && sent;
  const rowState = (i: number) => {
    if (!sent || scan < 0 || sent.res.status === 400) return undefined;
    if (scan === 3) return i === sent.res.hit ? "hit" : i < (sent.res.hit < 0 ? USERS.length : sent.res.hit) ? "miss" : undefined;
    return i === scan ? "scan" : i < scan ? "miss" : undefined;
  };

  return (
    <Demo
      slug="nosql"
      from="No SQL, But Injection"
      claim="Sign in as admin without knowing the password."
      embedded={embedded}
      stage={
        <div className="inj">
          <div className="inj__modes" role="group" aria-label="Server mode">
            <button type="button" aria-pressed={!secured} onClick={() => (setSecured(false), sent && send(password, false))}>
              Vulnerable route
            </button>
            <button type="button" aria-pressed={secured} onClick={() => (setSecured(true), sent && send(password, true))}>
              Secured route
            </button>
          </div>

          <form
            className="inj__form"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <p className="inj__label">POST /login</p>
            <label>
              <span>username</span>
              <input value={username} onChange={(e) => setUsername(e.target.value)} spellCheck={false} autoComplete="off" autoCapitalize="off" maxLength={60} />
            </label>
            <label>
              <span>password</span>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                maxLength={60}
                placeholder="type, or pick a payload below"
              />
            </label>
            <button type="submit" className="inj__send">
              Send
            </button>
          </form>

          <div className="inj__payloads">
            {PAYLOADS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="chipbtn"
                onClick={() => {
                  setPassword(p.value);
                  send(p.value);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="inj__server">
            <p className="inj__label">{secured ? "server · type check, then query" : "server · the body goes straight into the query"}</p>
            <pre className="inj__code">
              {secured && (
                <span className="inj__guard" data-tripped={(done && done.res.status === 400) || undefined}>
                  {'if (typeof password !== "string") return res.status(400)\n'}
                </span>
              )}
              {"users.findOne({ username: "}
              <b>{sent ? show(sent.u) : "…"}</b>
              {", password: "}
              <b data-op={(sent && typeof sent.p !== "string") || undefined}>{sent ? show(sent.p) : "…"}</b>
              {" })"}
            </pre>
            <ul className="inj__docs" aria-label="Users collection">
              {USERS.map((u, i) => (
                <li key={u.username} data-state={rowState(i)}>
                  <span>{u.username}</span>
                  <span>{u.role}</span>
                  <span aria-label="password hidden">••••••••</span>
                </li>
              ))}
            </ul>
            <p className="inj__res" data-status={done ? done.res.status : undefined} role="status">
              {done ? (
                <>
                  <b>{done.res.status}</b> {done.res.text}
                </>
              ) : scan >= 0 ? (
                "Checking documents…"
              ) : (
                "No request sent yet."
              )}
            </p>
          </div>
        </div>
      }
    >
      <p>
        Send <code>{'{"$ne": null}'}</code> as the password. To MongoDB that isn&rsquo;t text, it&rsquo;s an instruction: match any password that is <em>not null</em>. Every password
        qualifies, so the first admin document comes back.
      </p>
      <p>
        Then switch to the secured route and send it again. One type check, <em>is this actually a string?</em>, and the same request never reaches the database.
      </p>
      <p className="demo__fine">Three invented users and a small query matcher, all in your browser. Nothing is sent anywhere.</p>
    </Demo>
  );
}
