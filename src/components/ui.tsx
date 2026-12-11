import type { BandId } from "../scoring/types";
import type { Status } from "../scoring/engine";
import { BANDS } from "../scoring/rubric";
import { href } from "../lib/router";

export const BAND_COLOR: Record<BandId, { solid: string; tint: string; text: string }> = {
  must: { solid: "#0AAC23", tint: "#C8EECF", text: "#006C10" },
  sprint: { solid: "#257DE0", tint: "#E6F0FC", text: "#0F4A96" },
  unproven: { solid: "#FBB315", tint: "#FDE9B8", text: "#7A5300" },
  rework: { solid: "#F18A59", tint: "#FBDCCB", text: "#8A3A12" },
  dont: { solid: "#DC3C3D", tint: "#F6D0D0", text: "#9B1C1D" },
};

export function Logo() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="8" fill="#3F4FD8" />
      <path d="M8 18l4-5 3 3 5-7" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const APP_NAME = "Should I Build It?";

export function Header({ children, dark = false }: { children?: React.ReactNode; dark?: boolean }) {
  return (
    <header className={dark ? "site-header dark" : "site-header"}>
      <nav className="container" aria-label="Main">
        <a className="logo" href={href({ name: "home" })}>
          <Logo /> {APP_NAME}
        </a>
        <div className="nav-links">
          {children ?? (
            <>
              <a href={href({ name: "methodology" })}>Scoring criteria</a>
              <a href={href({ name: "sample" })}>Sample report</a>
              <a className="btn btn-primary" href={href({ name: "rate" })}>Rate my idea</a>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <span>© {APP_NAME}</span>
      <span>The score is a structured thinking tool, not a prediction. The best test of an idea is real customers.</span>
    </footer>
  );
}

/** Band icon: color plus a distinct glyph, so the band never relies on color alone. */
export function BandIcon({ band, size = 16 }: { band: BandId; size?: number }) {
  const c = BAND_COLOR[band].solid;
  const dark = band === "unproven" || band === "rework";
  const stroke = dark ? "#14161A" : "#fff";
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill={c} />
      {band === "must" && <path d="M4.5 8.5l2.2 2.2L11.5 5.8" stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" />}
      {band === "sprint" && <path d="M5 8h6M8.5 5.5L11 8l-2.5 2.5" stroke={stroke} strokeWidth="1.8" fill="none" strokeLinecap="round" />}
      {(band === "unproven" || band === "rework") && <path d="M8 4.5v4.5M8 11.2v.3" stroke={stroke} strokeWidth="2" strokeLinecap="round" />}
      {band === "dont" && <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke={stroke} strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
}

const STATUS_META: Record<Status, { label: string; color: string }> = {
  strong: { label: "Strong", color: "#0AAC23" },
  ok: { label: "OK", color: "#FBB315" },
  weak: { label: "Weak", color: "#F18A59" },
};

export function StatusBadge({ status }: { status: Status }) {
  const m = STATUS_META[status];
  return (
    <span className="status">
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="8" fill={m.color} />
        {status === "strong" && <path d="M4.5 8.5l2.2 2.2L11.5 5.8" stroke="#fff" strokeWidth="2" fill="none" />}
        {status === "ok" && <path d="M5 8h6" stroke="#14161A" strokeWidth="2" strokeLinecap="round" />}
        {status === "weak" && <path d="M8 4.5v4.5M8 11.2v.3" stroke="#14161A" strokeWidth="2" strokeLinecap="round" />}
      </svg>
      {m.label}
    </span>
  );
}

/** The 0–100 scale split into the five bands, with an optional marker. */
export function BandScale({ value, solid = false }: { value?: number; solid?: boolean }) {
  const ordered = [...BANDS].reverse();
  return (
    <div>
      <div className="band-scale">
        <div className="segments">
          {ordered.map((b, i) => (
            <span
              key={b.id}
              title={`${b.min}–${b.max}: ${b.label}`}
              style={{
                flex: b.max - b.min + 1,
                background: solid || (value !== undefined && value >= b.min && value <= b.max) ? BAND_COLOR[b.id].solid : BAND_COLOR[b.id].tint,
                borderRadius: i === 0 ? "4px 0 0 4px" : i === ordered.length - 1 ? "0 4px 4px 0" : 0,
              }}
            />
          ))}
        </div>
        {value !== undefined && <span className="marker" style={{ left: `${value}%` }} aria-hidden="true" />}
      </div>
      <div className="band-ticks" aria-hidden="true">
        {ordered.map((b, i) => (
          <span key={b.id} style={{ flex: b.max - b.min + 1, display: "flex", justifyContent: "space-between" }}>
            <span>{b.min}</span>
            {i === ordered.length - 1 && <span>100</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
