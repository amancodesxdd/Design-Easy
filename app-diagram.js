/* ============================================================
   Design Easy — pastel isometric diagram engine (SVG + HTML)
   Every lesson gets its own 2D isometric scene on a light grid
   plane: outlined pastel blocks, people, pill labels, dashed and
   solid connectors with orange/green pulse dots.
   No external libraries. Reads CLAY_SCENES / LESSON_SCENES.
   ============================================================ */

(function () {
  "use strict";

  const TAU = Math.PI * 2;
  /* ground-plane squash + world-height scale for the isometric projection */
  const ISO_Y = 0.56;
  const YS = 0.86;

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function easeOut(x) { const c = clamp(x, 0, 1); return 1 - Math.pow(1 - c, 3); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- colour helpers ---------- */
  function hexToRgb(hex) {
    let h = String(hex || "#888888").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    const c = function (v) { return clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0"); };
    return "#" + c(r) + c(g) + c(b);
  }
  function mixHex(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  }
  function shade(hex, amt) { return amt >= 0 ? mixHex(hex, "#ffffff", amt) : mixHex(hex, "#000000", -amt); }

  /* ---------- flat illustration palette ---------- */
  const IC = {
    ink: "#2a2d35", paper: "#fffdf8", white: "#ffffff",
    blue: "#5e9cf2", sky: "#8ccbf6", violet: "#a78bf6", lilac: "#cdbdf8",
    teal: "#3ec3b1", aqua: "#8fe0d8", green: "#6fd486", lime: "#bde36a",
    yellow: "#ffd45e", amber: "#ffb84a", orange: "#ff9348", peach: "#ffb38a",
    red: "#ff6b6b", pink: "#ff8fb8", rose: "#ff9fb6", slate: "#a9b6c5", grey: "#d9dfe6",
    brown: "#b98a63", cream: "#fff1d6", navy: "#44506a", trousers: "#4a5570"
  };

  const SHIRTS = {
    mOrange: "#ff9a4d", mBlue: "#5e9cf2", mGreen: "#63cf84", mTeal: "#3ec3b1",
    mPink: "#ff8fb8", mSky: "#8ccbf6", mViolet: "#a78bf6", mAmber: "#ffb84a",
    mYellow: "#ffd45e", mRed: "#ff7d7d"
  };
  const SHIRT_KEYS = ["mBlue", "mOrange", "mGreen", "mTeal", "mPink", "mViolet", "mSky", "mAmber"];
  const DISC_BY_SHIRT = {
    mOrange: "yellow", mBlue: "sky", mGreen: "lime", mTeal: "aqua", mPink: "rose",
    mSky: "blue", mViolet: "lilac", mAmber: "peach", mYellow: "peach", mRed: "rose"
  };
  const TILE_PALETTE = ["sky", "green", "yellow", "lilac", "peach", "aqua", "rose", "lime"];
  const TYPE_TINT = {
    db: "lilac", disk: "slate", replica: "sky", cache: "yellow", queue: "yellow",
    bucket: "yellow", lock: "rose", key: "rose", security: "sky", cloud: "sky",
    globe: "sky", chart: "sky", dns: "yellow", gateway: "yellow", api: "green",
    hash: "lilac", token: "yellow", chip: "peach", funnel: "peach", clock: "peach",
    repo: "peach", file: "sky", table: "lilac", presence: "aqua", leader: "yellow",
    you: "peach", server: "green", image: "sky", envelope: "sky"
  };
  const HALO_COLORS = {
    orange: "#ff8a3d", green: "#2fbf71", gold: "#e7ad2a", rose: "#e5567a",
    red: "#e05252", ink: "#2a2d35"
  };
  const TUBE_COLORS = {
    orange: { halo: "#ff9a52", core: "#ff8a3d", top: "#fff3e6", left: "#ffb578", right: "#ff8a3d" },
    green: { halo: "#5fd68f", core: "#2fbf71", top: "#eefbf2", left: "#8fe3ae", right: "#2fbf71" },
    gold: { halo: "#f4c75a", core: "#e7ad2a", top: "#fffaea", left: "#ffe08a", right: "#e7ad2a" },
    rose: { halo: "#f48aa8", core: "#e5567a", top: "#fff0f5", left: "#ff9bb8", right: "#e5567a" }
  };

  function hashStr(s) {
    let h = 2166136261;
    s = String(s || "");
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }

  /* ---------- SVG string helpers ---------- */
  function pathFromPts(pts, close, yOff) {
    let d = "";
    for (let i = 0; i < pts.length; i++) {
      d += (i ? "L" : "M") + pts[i].x.toFixed(1) + " " + (pts[i].y + (yOff || 0)).toFixed(1);
    }
    return d + (close ? "Z" : "");
  }
  /* sampled rounded rectangle outline in the local ground plane (u, v) */
  function rrPoly(half, r, seg) {
    seg = seg || 5;
    const pts = [];
    const c = Math.max(0.001, Math.min(r, half - 0.001));
    const corners = [
      [half - c, half - c, 0, Math.PI / 2],
      [-(half - c), half - c, Math.PI / 2, Math.PI],
      [-(half - c), -(half - c), Math.PI, Math.PI * 1.5],
      [half - c, -(half - c), Math.PI * 1.5, TAU]
    ];
    for (let k = 0; k < 4; k++) {
      const cn = corners[k];
      for (let i = 0; i <= seg; i++) {
        const a = cn[2] + (cn[3] - cn[2]) * (i / seg);
        pts.push({ u: cn[0] + Math.cos(a) * c, v: cn[1] + Math.sin(a) * c });
      }
    }
    return pts;
  }

  /* ============================================================
     Flat pictograms on the isometric tiles
     Local box: base at y = 0, top around y = -1.8, x in [-1, 1].
     `.ol` shapes get a 2px ink outline; `.st` strokes stay crisp
     at any scale thanks to non-scaling-stroke.
     ============================================================ */
  function iconMarkup(type) {
    const k = IC.ink;
    switch (type) {
      case "you":
        return `
          <rect class="ol" x="-0.94" y="-1.62" width="1.88" height="1.5" rx="0.28" fill="${IC.blue}"/>
          <rect class="ol" x="-0.68" y="-1.22" width="1.36" height="0.86" rx="0.14" fill="${IC.paper}" style="stroke-width:1.7"/>
          <circle cx="-0.66" cy="-1.42" r="0.075" fill="${IC.red}"/>
          <circle cx="-0.43" cy="-1.42" r="0.075" fill="${IC.yellow}"/>
          <circle cx="-0.2" cy="-1.42" r="0.075" fill="${IC.green}"/>
          <path class="st" d="M-0.46 -0.98 H0.3 M-0.46 -0.74 H0.02" stroke="${IC.slate}" stroke-width="2.2"/>
          <path class="ol" d="M0.16 -0.84 L0.16 -0.26 L0.36 -0.44 L0.5 -0.16 L0.64 -0.22 L0.5 -0.5 L0.74 -0.52 Z" fill="${IC.paper}" style="stroke-width:1.7"/>`;
      case "dns":
        return `
          <circle class="ol" cx="-0.2" cy="-1.12" r="0.62" fill="${IC.sky}"/>
          <ellipse cx="-0.38" cy="-1.3" rx="0.2" ry="0.12" fill="${IC.paper}" opacity=".75" transform="rotate(-28 -0.38 -1.3)"/>
          <line class="st" x1="0.26" y1="-0.66" x2="0.84" y2="-0.08" stroke="${IC.ink}" stroke-width="11"/>
          <line class="st" x1="0.26" y1="-0.66" x2="0.84" y2="-0.08" stroke="${IC.teal}" stroke-width="5.8"/>`;
      case "server":
        return `
          <rect class="ol" x="-0.86" y="-1.68" width="1.72" height="0.68" rx="0.2" fill="${IC.blue}"/>
          <rect class="ol" x="-0.86" y="-0.88" width="1.72" height="0.68" rx="0.2" fill="${IC.violet}"/>
          <circle cx="0.56" cy="-1.34" r="0.11" fill="${IC.yellow}"/>
          <circle cx="0.56" cy="-0.54" r="0.11" fill="${IC.yellow}"/>
          <path class="st" d="M-0.6 -1.34 H0.14 M-0.6 -0.54 H0.14" stroke="${IC.paper}" stroke-width="3"/>`;
      case "db":
        return `
          <path class="ol" d="M-0.7 -1.42 V-0.36 A0.7 0.24 0 0 0 0.7 -0.36 V-1.42 Z" fill="${IC.violet}"/>
          <path class="st" d="M-0.7 -0.99 A0.7 0.24 0 0 0 0.7 -0.99 M-0.7 -0.66 A0.7 0.24 0 0 0 0.7 -0.66" stroke="${IC.paper}" stroke-width="2.2"/>
          <ellipse class="ol" cx="0" cy="-1.42" rx="0.7" ry="0.25" fill="${IC.lilac}"/>
          <circle cx="0.34" cy="-1.44" r="0.07" fill="${IC.yellow}"/>`;
      case "cache":
        return `<path class="ol" d="M0.2 -1.86 L-0.64 -0.78 H-0.08 L-0.26 0.02 L0.64 -1.06 H0.04 Z" fill="${IC.yellow}"/>
          <path class="st" d="M0 -1.26 L-0.14 -1.04" stroke="${IC.paper}" stroke-width="2.4"/>`;
      case "repo":
        return `
          <rect class="ol" x="-0.76" y="-1.56" width="1.52" height="1.46" rx="0.22" fill="${IC.amber}"/>
          <rect x="-0.14" y="-1.56" width="0.28" height="1.46" fill="${IC.paper}" style="stroke:${k};stroke-width:1.8;vector-effect:non-scaling-stroke"/>
          <rect x="-0.76" y="-1.0" width="1.52" height="0.26" fill="${IC.paper}" style="stroke:${k};stroke-width:1.8;vector-effect:non-scaling-stroke"/>`;
      case "gateway":
        return `
          <path class="ol" d="M-0.86 0 V-1.06 C-0.86 -1.7 -0.44 -1.88 0 -1.88 C0.44 -1.88 0.86 -1.7 0.86 -1.06 V0 H0.46 V-1.02 C0.46 -1.4 0.26 -1.52 0 -1.52 C-0.26 -1.52 -0.46 -1.4 -0.46 -1.02 V0 Z" fill="${IC.teal}"/>
          <path class="st" d="M-0.24 -1.2 L0 -0.9 L0.24 -1.2" stroke="${IC.paper}" stroke-width="3"/>`;
      case "queue":
        return `
          <rect class="ol" x="-0.86" y="-1.72" width="1.72" height="0.44" rx="0.16" fill="${IC.yellow}"/>
          <rect class="ol" x="-0.62" y="-1.1" width="1.6" height="0.44" rx="0.16" fill="${IC.blue}"/>
          <rect class="ol" x="-0.98" y="-0.48" width="1.6" height="0.44" rx="0.16" fill="${IC.violet}"/>
          <circle cx="-0.6" cy="-1.5" r="0.075" fill="${IC.ink}"/>
          <circle cx="-0.36" cy="-0.88" r="0.075" fill="${IC.ink}"/>
          <circle cx="-0.72" cy="-0.26" r="0.075" fill="${IC.ink}"/>`;
      case "replica":
        return `
          <rect class="ol" x="-0.9" y="-1.8" width="1.22" height="1.22" rx="0.26" fill="${IC.blue}"/>
          <rect class="ol" x="-0.32" y="-1.24" width="1.22" height="1.22" rx="0.26" fill="${IC.teal}"/>
          <rect x="-0.04" y="-0.96" width="0.66" height="0.66" rx="0.14" fill="${IC.paper}" style="stroke:${k};stroke-width:1.8;vector-effect:non-scaling-stroke"/>
          <path class="st" d="M0.13 -0.64 L0.26 -0.5 L0.48 -0.78" stroke="${IC.green}" stroke-width="3.4"/>`;
      case "lock":
        return `
          <path class="st" d="M-0.42 -1.0 V-1.3 A0.42 0.42 0 0 1 0.42 -1.3 V-1.0" stroke="${IC.ink}" stroke-width="12"/>
          <path class="st" d="M-0.42 -1.0 V-1.3 A0.42 0.42 0 0 1 0.42 -1.3 V-1.0" stroke="${IC.amber}" stroke-width="6.4"/>
          <rect class="ol" x="-0.74" y="-1.06" width="1.48" height="1.06" rx="0.26" fill="${IC.yellow}"/>
          <circle cx="0" cy="-0.66" r="0.17" fill="${IC.paper}" style="stroke:${k};stroke-width:1.8;vector-effect:non-scaling-stroke"/>
          <rect x="-0.08" y="-0.58" width="0.16" height="0.34" rx="0.05" fill="${IC.paper}" style="stroke:${k};stroke-width:1.8;vector-effect:non-scaling-stroke"/>`;
      case "presence":
        return `
          <circle class="ol" cx="-0.52" cy="-0.2" r="0.22" fill="${IC.orange}"/>
          <path class="st" d="M-0.52 -0.62 A0.42 0.42 0 0 1 -0.1 -0.2" stroke="${IC.ink}" stroke-width="11"/>
          <path class="st" d="M-0.52 -0.62 A0.42 0.42 0 0 1 -0.1 -0.2" stroke="${IC.pink}" stroke-width="5.6"/>
          <path class="st" d="M-0.52 -1.04 A0.84 0.84 0 0 1 0.32 -0.2" stroke="${IC.ink}" stroke-width="11"/>
          <path class="st" d="M-0.52 -1.04 A0.84 0.84 0 0 1 0.32 -0.2" stroke="${IC.pink}" stroke-width="5.6"/>
          <path class="st" d="M-0.52 -1.46 A1.26 1.26 0 0 1 0.74 -0.2" stroke="${IC.ink}" stroke-width="11"/>
          <path class="st" d="M-0.52 -1.46 A1.26 1.26 0 0 1 0.74 -0.2" stroke="${IC.pink}" stroke-width="5.6"/>`;
      case "security":
        return `
          <path class="ol" d="M0 -1.88 C0.24 -1.74 0.5 -1.68 0.8 -1.66 V-0.88 C0.8 -0.38 0.46 -0.08 0 0.06 C-0.46 -0.08 -0.8 -0.38 -0.8 -0.88 V-1.66 C-0.5 -1.68 -0.24 -1.74 0 -1.88 Z" fill="${IC.blue}"/>
          <path class="st" d="M-0.3 -0.92 L-0.06 -0.64 L0.38 -1.18" stroke="${IC.paper}" stroke-width="5.2"/>`;
      case "cloud":
        return `
          <circle class="ol" cx="-0.54" cy="-0.72" r="0.42" fill="${IC.sky}"/>
          <circle class="ol" cx="0" cy="-1.06" r="0.6" fill="${IC.sky}"/>
          <circle class="ol" cx="0.56" cy="-0.72" r="0.44" fill="${IC.sky}"/>
          <rect class="ol" x="-0.56" y="-0.88" width="1.14" height="0.46" rx="0.2" fill="${IC.sky}"/>
          <circle cx="0" cy="-1.06" r="0.14" fill="${IC.yellow}" style="stroke:${k};stroke-width:1.6;vector-effect:non-scaling-stroke"/>`;
      case "leader":
        return `
          <path class="ol" d="M-0.82 -0.4 L-1.0 -1.5 L-0.42 -1.04 L0 -1.78 L0.42 -1.04 L1.0 -1.5 L0.82 -0.4 Z" fill="${IC.yellow}"/>
          <rect class="ol" x="-0.88" y="-0.42" width="1.76" height="0.36" rx="0.14" fill="${IC.amber}"/>
          <circle cx="-0.44" cy="-0.24" r="0.075" fill="${IC.paper}"/>
          <circle cx="0" cy="-0.24" r="0.075" fill="${IC.paper}"/>
          <circle cx="0.44" cy="-0.24" r="0.075" fill="${IC.paper}"/>
          <circle class="ol" cx="0" cy="-1.82" r="0.1" fill="${IC.red}" style="stroke-width:1.6"/>`;
      case "api":
        return `
          <path class="ol" d="M0 -1.86 L0.86 -1.38 V-0.42 L0 -0.02 L-0.86 -0.42 V-1.38 Z" fill="${IC.teal}"/>
          <path class="st" d="M-0.1 -1.26 L-0.32 -0.92 L-0.1 -0.58 M0.1 -1.26 L0.32 -0.92 L0.1 -0.58" stroke="${IC.paper}" stroke-width="3.4"/>`;
      case "funnel":
        return `
          <circle cx="-0.52" cy="-1.72" r="0.12" fill="${IC.red}" style="stroke:${k};stroke-width:1.6;vector-effect:non-scaling-stroke"/>
          <circle cx="-0.04" cy="-1.86" r="0.12" fill="${IC.blue}" style="stroke:${k};stroke-width:1.6;vector-effect:non-scaling-stroke"/>
          <circle cx="0.44" cy="-1.72" r="0.12" fill="${IC.green}" style="stroke:${k};stroke-width:1.6;vector-effect:non-scaling-stroke"/>
          <path class="ol" d="M-0.92 -1.54 H0.92 L0.22 -0.68 V-0.02 H-0.22 V-0.68 Z" fill="${IC.orange}"/>
          <path class="st" d="M-0.84 -1.4 H0.84" stroke="${IC.paper}" stroke-width="2.6"/>`;
      case "bucket":
        return `
          <path class="st" d="M-0.58 -1.18 C-0.66 -1.92 0.66 -1.92 0.58 -1.18" stroke="${IC.ink}" stroke-width="4.4"/>
          <path class="ol" d="M-0.76 -1.22 H0.76 L0.56 -0.02 H-0.56 Z" fill="${IC.teal}"/>
          <ellipse class="ol" cx="0" cy="-1.22" rx="0.76" ry="0.22" fill="${IC.aqua}"/>
          <circle cx="-0.34" cy="-1.24" r="0.15" fill="${IC.yellow}" style="stroke:${k};stroke-width:1.7;vector-effect:non-scaling-stroke"/>
          <circle cx="0.04" cy="-1.32" r="0.15" fill="${IC.yellow}" style="stroke:${k};stroke-width:1.7;vector-effect:non-scaling-stroke"/>
          <circle cx="0.38" cy="-1.22" r="0.15" fill="${IC.yellow}" style="stroke:${k};stroke-width:1.7;vector-effect:non-scaling-stroke"/>`;
      case "clock":
        return `
          <circle class="ol" cx="0" cy="-0.94" r="0.88" fill="${IC.orange}"/>
          <circle class="ol" cx="0" cy="-0.94" r="0.66" fill="${IC.paper}" style="stroke-width:1.7"/>
          <path class="st" d="M0 -1.36 V-0.94 L0.3 -0.74" stroke="${IC.ink}" stroke-width="3.2"/>
          <circle cx="0" cy="-0.94" r="0.09" fill="${IC.teal}"/>`;
      case "globe":
        return `
          <circle class="ol" cx="0" cy="-0.94" r="0.88" fill="${IC.sky}"/>
          <path class="ol" d="M-0.52 -1.3 C-0.24 -1.46 0.04 -1.32 -0.06 -1.06 C-0.2 -0.9 -0.48 -1.0 -0.52 -1.3 Z" fill="${IC.green}" style="stroke-width:1.7"/>
          <path class="ol" d="M0.24 -0.98 C0.48 -1.1 0.66 -0.86 0.56 -0.62 C0.44 -0.44 0.18 -0.54 0.16 -0.74 C0.14 -0.86 0.16 -0.92 0.24 -0.98 Z" fill="${IC.green}" style="stroke-width:1.7"/>
          <path class="st" d="M-0.88 -0.94 A0.88 0.46 0 0 0 0.88 -0.94 M-0.42 -1.74 C-0.06 -1.42 -0.06 -0.46 -0.42 -0.14 M0.42 -1.74 C0.06 -1.42 0.06 -0.46 0.42 -0.14" stroke="${IC.paper}" stroke-width="2"/>`;
      case "file":
        return `
          <path class="ol" d="M-0.62 0 V-1.72 Q-0.62 -1.86 -0.48 -1.86 H0.26 L0.62 -1.5 V-0.14 Q0.62 0 0.48 0 Z" fill="${IC.paper}"/>
          <path class="st" d="M0.26 -1.86 V-1.5 H0.62" stroke="${IC.ink}" stroke-width="2"/>
          <path class="st" d="M-0.34 -1.22 H0.18" stroke="${IC.blue}" stroke-width="3"/>
          <path class="st" d="M-0.34 -0.92 H0.34 M-0.34 -0.62 H0.34 M-0.34 -0.32 H0.02" stroke="${IC.slate}" stroke-width="2.4"/>`;
      case "image":
        return `
          <rect class="ol" x="-0.84" y="-1.64" width="1.68" height="1.62" rx="0.22" fill="${IC.paper}"/>
          <rect x="-0.64" y="-1.44" width="1.28" height="1.22" rx="0.1" fill="${IC.sky}"/>
          <circle cx="0.3" cy="-1.14" r="0.16" fill="${IC.yellow}" style="stroke:${IC.ink};stroke-width:1.7;vector-effect:non-scaling-stroke"/>
          <path class="ol" d="M-0.64 -0.22 L-0.16 -0.9 L0.14 -0.5 L0.34 -0.74 L0.64 -0.22 Z" fill="${IC.green}" style="stroke-width:1.8"/>`;
      case "envelope":
        return `
          <rect class="ol" x="-0.86" y="-1.44" width="1.72" height="1.2" rx="0.16" fill="${IC.paper}"/>
          <path class="ol" d="M-0.82 -1.36 L0 -0.7 L0.82 -1.36" fill="none" style="stroke:${IC.blue};stroke-width:2.6"/>
          <circle class="ol" cx="0.66" cy="-1.5" r="0.2" fill="${IC.red}" style="stroke-width:1.7"/>`;
      case "table":
        return `
          <rect class="ol" x="-0.84" y="-1.64" width="1.68" height="1.64" rx="0.18" fill="${IC.paper}"/>
          <path class="ol" d="M-0.84 -1.44 Q-0.84 -1.64 -0.64 -1.64 H0.64 Q0.84 -1.64 0.84 -1.44 V-1.28 H-0.84 Z" fill="${IC.blue}" style="stroke-width:1.8"/>
          <path class="st" d="M-0.22 -1.28 V-0.0 M0.28 -1.28 V-0.0 M-0.84 -0.86 H0.84 M-0.84 -0.44 H0.84" stroke="${IC.ink}" stroke-width="1.9"/>
          <rect x="-0.72" y="-1.18" width="0.4" height="0.24" rx="0.07" fill="${IC.sky}"/>
          <rect x="-0.12" y="-1.18" width="0.3" height="0.24" rx="0.07" fill="${IC.lilac}"/>
          <rect x="-0.72" y="-0.76" width="0.4" height="0.24" rx="0.07" fill="${IC.yellow}"/>
          <rect x="0.38" y="-0.76" width="0.34" height="0.24" rx="0.07" fill="${IC.peach}"/>
          <rect x="-0.12" y="-0.34" width="0.3" height="0.24" rx="0.07" fill="${IC.green}"/>
          <rect x="0.38" y="-0.34" width="0.34" height="0.24" rx="0.07" fill="${IC.aqua}"/>`;
      case "hash":
        return `
          <g class="st" stroke="${IC.ink}" stroke-width="12">
            <line x1="-0.2" y1="-1.74" x2="-0.44" y2="0"/><line x1="0.3" y1="-1.74" x2="0.06" y2="0"/>
            <line x1="-0.8" y1="-1.18" x2="0.78" y2="-1.18"/><line x1="-0.9" y1="-0.54" x2="0.68" y2="-0.54"/>
          </g>
          <g class="st" stroke="${IC.violet}" stroke-width="6">
            <line x1="-0.2" y1="-1.74" x2="-0.44" y2="0"/><line x1="0.3" y1="-1.74" x2="0.06" y2="0"/>
            <line x1="-0.8" y1="-1.18" x2="0.78" y2="-1.18"/><line x1="-0.9" y1="-0.54" x2="0.68" y2="-0.54"/>
          </g>`;
      case "key":
        return `
          <circle class="ol" cx="0" cy="-1.42" r="0.38" fill="${IC.yellow}"/>
          <circle cx="0" cy="-1.42" r="0.15" fill="${IC.paper}" style="stroke:${k};stroke-width:1.8;vector-effect:non-scaling-stroke"/>
          <rect class="ol" x="-0.11" y="-1.1" width="0.22" height="1.1" rx="0.06" fill="${IC.yellow}"/>
          <rect class="ol" x="0.08" y="-0.56" width="0.38" height="0.2" rx="0.05" fill="${IC.yellow}"/>
          <rect class="ol" x="0.08" y="-0.26" width="0.26" height="0.2" rx="0.05" fill="${IC.yellow}"/>`;
      case "chip":
        return `
          <g class="st" stroke="${IC.ink}" stroke-width="9">
            <path d="M-0.42 -1.56 V-1.44 M0 -1.56 V-1.44 M0.42 -1.56 V-1.44 M-0.42 -0.3 V-0.16 M0 -0.3 V-0.16 M0.42 -0.3 V-0.16 M-0.8 -1.18 H-0.62 M-0.8 -0.88 H-0.62 M-0.8 -0.58 H-0.62 M0.62 -1.18 H0.8 M0.62 -0.88 H0.8 M0.62 -0.58 H0.8"/>
          </g>
          <g class="st" stroke="${IC.amber}" stroke-width="4.4">
            <path d="M-0.42 -1.56 V-1.44 M0 -1.56 V-1.44 M0.42 -1.56 V-1.44 M-0.42 -0.3 V-0.16 M0 -0.3 V-0.16 M0.42 -0.3 V-0.16 M-0.8 -1.18 H-0.62 M-0.8 -0.88 H-0.62 M-0.8 -0.58 H-0.62 M0.62 -1.18 H0.8 M0.62 -0.88 H0.8 M0.62 -0.58 H0.8"/>
          </g>
          <rect class="ol" x="-0.62" y="-1.44" width="1.24" height="1.14" rx="0.2" fill="${IC.navy}"/>
          <rect x="-0.32" y="-1.16" width="0.64" height="0.58" rx="0.1" fill="${IC.paper}" style="stroke:${k};stroke-width:1.8;vector-effect:non-scaling-stroke"/>
          <path class="st" d="M-0.18 -0.96 H0.2 M-0.18 -0.8 H0.06" stroke="${IC.slate}" stroke-width="2"/>`;
      case "chart":
        return `
          <rect class="ol" x="-0.9" y="-1.66" width="1.8" height="1.24" rx="0.2" fill="${IC.paper}"/>
          <rect x="-0.62" y="-1.06" width="0.24" height="0.46" rx="0.06" fill="${IC.blue}"/>
          <rect x="-0.24" y="-1.3" width="0.24" height="0.7" rx="0.06" fill="${IC.orange}"/>
          <rect x="0.14" y="-0.92" width="0.24" height="0.32" rx="0.06" fill="${IC.teal}"/>
          <rect x="0.5" y="-1.4" width="0.2" height="0.8" rx="0.06" fill="${IC.violet}"/>
          <rect class="ol" x="-0.12" y="-0.42" width="0.24" height="0.2" fill="${IC.slate}"/>
          <rect class="ol" x="-0.5" y="-0.24" width="1.0" height="0.14" rx="0.07" fill="${IC.slate}"/>`;
      case "disk":
        return `
          <path class="ol" d="M-0.86 -0.72 V-0.28 A0.86 0.3 0 0 0 0.86 -0.28 V-0.72 Z" fill="${IC.slate}"/>
          <ellipse class="ol" cx="0" cy="-0.72" rx="0.86" ry="0.32" fill="${IC.sky}"/>
          <ellipse cx="0" cy="-0.72" rx="0.56" ry="0.19" fill="${IC.paper}" style="stroke:${k};stroke-width:1.8;vector-effect:non-scaling-stroke"/>
          <ellipse cx="0" cy="-0.72" rx="0.2" ry="0.07" fill="${IC.blue}" style="stroke:${k};stroke-width:1.6;vector-effect:non-scaling-stroke"/>
          <path class="st" d="M0.5 -0.72 L0.74 -0.56" stroke="${IC.ink}" stroke-width="3.4"/>
          <circle cx="0.6" cy="-0.36" r="0.08" fill="${IC.green}"/>
          <path class="st" d="M-0.62 -0.92 L-0.38 -0.99" stroke="${IC.paper}" stroke-width="2.4"/>`;
      case "token":
        return `
          <circle class="ol" cx="0" cy="-0.88" r="0.82" fill="${IC.yellow}"/>
          <circle cx="0" cy="-0.88" r="0.6" fill="none" style="stroke:${IC.amber};stroke-width:3;vector-effect:non-scaling-stroke"/>
          <path class="st" d="M-0.2 -1.14 H0.2 M0 -1.14 V-0.62 M-0.22 -0.88 H0.22" stroke="${IC.ink}" stroke-width="3.4"/>`;
      default:
        return `
          <rect class="ol" x="-0.7" y="-1.5" width="1.4" height="1.4" rx="0.3" fill="${IC.sky}"/>
          <circle cx="0" cy="-0.8" r="0.26" fill="${IC.paper}" style="stroke:${k};stroke-width:1.8;vector-effect:non-scaling-stroke"/>`;
    }
  }

  /* ============================================================
     People — upright outlined figures standing on pastel discs
     Local box: feet at y = 0, head top near y = -2.3.
     ============================================================ */
  function personMarkup(kind, o) {
    const k = IC.ink;
    const shirt = o.shirt, shirtDark = shade(shirt, -0.16), skin = o.skin, hair = o.hair;
    const longHair = o.longHair;
    let out = "";
    out += `<ellipse cx="0" cy="0" rx="0.56" ry="0.15" fill="${k}" opacity=".13"/>`;
    /* long hair behind the head */
    if (longHair) {
      out += `<rect class="ol" x="-0.46" y="-2.1" width="0.2" height="0.66" rx="0.1" fill="${hair}" style="stroke-width:1.8"/>` +
        `<rect class="ol" x="0.26" y="-2.1" width="0.2" height="0.66" rx="0.1" fill="${hair}" style="stroke-width:1.8"/>`;
    }
    /* legs + shoes */
    out += `<rect class="ol" x="-0.28" y="-0.86" width="0.23" height="0.78" rx="0.1" fill="${o.trousers}" style="stroke-width:1.8"/>` +
      `<rect class="ol" x="0.05" y="-0.86" width="0.23" height="0.78" rx="0.1" fill="${o.trousers}" style="stroke-width:1.8"/>` +
      `<rect class="ol" x="-0.37" y="-0.15" width="0.36" height="0.17" rx="0.08" fill="${o.shoes}" style="stroke-width:1.8"/>` +
      `<rect class="ol" x="0.01" y="-0.15" width="0.36" height="0.17" rx="0.08" fill="${o.shoes}" style="stroke-width:1.8"/>`;
    /* arms */
    out += `<rect class="ol" x="-0.64" y="-1.48" width="0.25" height="0.64" rx="0.12" fill="${shirtDark}" style="stroke-width:1.8"/>` +
      `<rect class="ol" x="0.39" y="-1.48" width="0.25" height="0.64" rx="0.12" fill="${shirtDark}" style="stroke-width:1.8"/>`;
    /* torso */
    out += `<rect class="ol" x="-0.43" y="-1.58" width="0.86" height="0.88" rx="0.28" fill="${shirt}"/>`;
    /* neck + head */
    out += `<rect x="-0.09" y="-1.68" width="0.18" height="0.18" fill="${skin}" style="stroke:${k};stroke-width:1.7;vector-effect:non-scaling-stroke"/>` +
      `<circle class="ol" cx="0" cy="-1.97" r="0.35" fill="${skin}"/>`;
    /* hair cap */
    out += `<path class="ol" d="M-0.37 -1.96 C-0.44 -2.44 0.44 -2.46 0.37 -1.96 C0.27 -2.14 0.08 -2.17 -0.06 -2.1 C-0.19 -2.12 -0.3 -2.06 -0.37 -1.96 Z" fill="${hair}" style="stroke-width:1.9"/>`;
    /* face */
    out += `<circle cx="-0.115" cy="-1.95" r="0.042" fill="${k}"/><circle cx="0.115" cy="-1.95" r="0.042" fill="${k}"/>` +
      `<path class="st" d="M-0.09 -1.82 Q0 -1.74 0.09 -1.82" stroke="${k}" stroke-width="1.8"/>`;

    const hands = `<circle cx="-0.3" cy="-0.86" r="0.1" fill="${skin}" style="stroke:${k};stroke-width:1.8;vector-effect:non-scaling-stroke"/>` +
      `<circle cx="0.3" cy="-0.86" r="0.1" fill="${skin}" style="stroke:${k};stroke-width:1.8;vector-effect:non-scaling-stroke"/>`;

    if (kind === "developer" || kind === "attacker") {
      /* laptop with code lines */
      out += `<rect class="ol" x="-0.46" y="-1.42" width="0.92" height="0.6" rx="0.1" fill="${IC.navy}"/>` +
        `<path class="st" d="M-0.32 -1.28 H-0.02 M-0.32 -1.14 H0.12 M-0.32 -1.0 H-0.1" stroke="${IC.paper}" stroke-width="2"/>` +
        `<circle cx="0.26" cy="-1.22" r="0.055" fill="${IC.orange}"/><circle cx="0.26" cy="-1.04" r="0.055" fill="${IC.green}"/>` +
        `<rect class="ol" x="-0.6" y="-0.86" width="1.2" height="0.15" rx="0.07" fill="${IC.slate}"/>`;
    } else if (kind === "shopper") {
      out += `<path class="ol" d="M-0.3 -1.24 H0.34 L0.42 -0.5 H-0.38 Z" fill="${IC.amber}"/>` +
        `<path class="st" d="M-0.14 -1.24 C-0.16 -1.62 0.2 -1.62 0.18 -1.24" stroke="${k}" stroke-width="2.4"/>`;
    } else if (kind === "operator") {
      /* headset + chart tablet */
      out += `<path class="st" d="M-0.4 -2.02 C-0.46 -2.62 0.46 -2.62 0.4 -2.02" stroke="${k}" stroke-width="5.6"/>` +
        `<rect class="ol" x="-0.54" y="-2.06" width="0.2" height="0.34" rx="0.1" fill="${IC.orange}" style="stroke-width:1.8"/>` +
        `<rect class="ol" x="0.34" y="-2.06" width="0.2" height="0.34" rx="0.1" fill="${IC.orange}" style="stroke-width:1.8"/>` +
        `<rect class="ol" x="-0.3" y="-1.36" width="0.6" height="0.5" rx="0.1" fill="${IC.paper}"/>` +
        `<rect x="-0.2" y="-1.1" width="0.1" height="0.18" rx="0.03" fill="${IC.blue}"/>` +
        `<rect x="-0.04" y="-1.22" width="0.1" height="0.3" rx="0.03" fill="${IC.orange}"/>` +
        `<rect x="0.12" y="-1.16" width="0.1" height="0.24" rx="0.03" fill="${IC.teal}"/>`;
    } else {
      /* reader / default: phone in both hands */
      out += `<rect class="ol" x="-0.25" y="-1.36" width="0.5" height="0.52" rx="0.11" fill="${o.prop || IC.sky}"/>` +
        `<rect x="-0.16" y="-1.27" width="0.32" height="0.34" rx="0.05" fill="${IC.paper}" style="stroke:${k};stroke-width:1.7;vector-effect:non-scaling-stroke"/>`;
    }
    if (kind !== "shopper") out += hands;
    if (kind === "attacker") {
      /* hood + mask */
      out += `<path class="ol" d="M-0.5 -1.86 C-0.56 -2.46 0.56 -2.46 0.5 -1.86 C0.42 -1.66 0.2 -1.62 0 -1.6 C-0.2 -1.62 -0.42 -1.66 -0.5 -1.86 Z" fill="${IC.navy}" style="stroke-width:1.9"/>` +
        `<rect x="-0.3" y="-2.0" width="0.6" height="0.15" fill="${k}"/>`;
    }
    if (kind === "engineer") {
      out += `<path class="ol" d="M-0.42 -2.12 C-0.42 -2.62 0.42 -2.62 0.42 -2.12 Z" fill="${IC.yellow}" style="stroke-width:1.9"/>` +
        `<rect class="ol" x="-0.54" y="-2.18" width="1.08" height="0.13" rx="0.065" fill="${IC.amber}" style="stroke-width:1.8"/>`;
    }
    return out;
  }

  function figureMarkup(kind, def, idx) {
    const h = hashStr(def.id || String(idx));
    const shirtKey = SHIRTS[def.shirt] ? def.shirt : SHIRT_KEYS[(idx + h) % SHIRT_KEYS.length];
    const shirt = SHIRTS[shirtKey] || SHIRTS[def.shirt] || SHIRTS.mBlue;
    const skin = def.skin === "deep" ? "#c98a5c" : ["#ffc79b", "#f5b688", "#e9a576"][h % 3];
    const hair = def.hair === "dark" ? "#2b2a33" : def.hair === "cream" ? "#f1e3c8" : ["#3a2c25", "#5b3d2e", "#2b2a33"][h % 3];
    const longHair = (h % 3) === 1;
    const o = { shirt: shirt, skin: skin, hair: hair, longHair: longHair, trousers: ["#4a5570", "#3d4e66", "#5a6478", "#6b4f47"][h % 4], shoes: "#2f333c", prop: [IC.sky, IC.pink, IC.aqua, IC.yellow][h % 4] };
    if (kind === "crowd") {
      const shirts = [shirt, SHIRTS.mOrange, SHIRTS.mGreen];
      return `<g transform="translate(-0.5 0) scale(0.8)">${personMarkup("reader", Object.assign({}, o, { shirt: shirts[1] }))}</g>` +
        `<g transform="translate(0.5 -0.02) scale(0.8)">${personMarkup("reader", Object.assign({}, o, { shirt: shirts[2], longHair: !longHair }))}</g>` +
        `<g transform="translate(0 0.04) scale(0.94)">${personMarkup("reader", o)}</g>`;
    }
    const k2 = ["reader", "developer", "operator", "shopper", "engineer", "attacker"].indexOf(kind) !== -1 ? kind : "reader";
    return personMarkup(k2, o);
  }

  function crownMarkup() {
    return `<path class="ol" d="M-0.82 -0.42 L-1.0 -1.5 L-0.42 -1.04 L0 -1.78 L0.42 -1.04 L1.0 -1.5 L0.82 -0.42 Z" fill="${IC.yellow}"/>` +
      `<rect class="ol" x="-0.86" y="-0.44" width="1.72" height="0.34" rx="0.14" fill="${IC.amber}"/>` +
      `<circle class="ol" cx="-0.82" cy="-1.56" r="0.11" fill="${IC.paper}" style="stroke-width:1.7"/>` +
      `<circle class="ol" cx="0" cy="-1.86" r="0.12" fill="${IC.paper}" style="stroke-width:1.7"/>` +
      `<circle class="ol" cx="0.82" cy="-1.56" r="0.11" fill="${IC.paper}" style="stroke-width:1.7"/>`;
  }

  /* ============================================================
     Isometric projection & 2D slab helpers
     ============================================================ */
  const PUCK_R = 0.92;
  const FIG_R = 0.84;
  const SLAB_H = 0.80;
  const SLAB_R = 0.30;
  const SLAB_TH = 0.42;

  /* Front-facing ground boundary of a rounded square: left vertex -> front vertex -> right vertex. */
  function frontOutline(h, r, seg) {
    seg = seg || 5;
    const c = Math.max(0.001, Math.min(r, h - 0.001));
    const pts = [];
    let i, a;
    for (i = 0; i <= seg; i++) {
      a = 0.75 * Math.PI + (0.5 * Math.PI - 0.75 * Math.PI) * (i / seg);
      pts.push({ u: -h + c + Math.cos(a) * c, v: h - c + Math.sin(a) * c });
    }
    for (i = 0; i <= seg; i++) pts.push({ u: -h + c + (2 * (h - c)) * (i / seg), v: h });
    for (i = 0; i <= seg; i++) {
      a = 0.5 * Math.PI + (0 - 0.5 * Math.PI) * (i / seg);
      pts.push({ u: h - c + Math.cos(a) * c, v: h - c + Math.sin(a) * c });
    }
    for (i = 0; i <= seg; i++) pts.push({ u: h, v: h - c - (2 * (h - c)) * (i / seg) });
    for (i = 0; i <= seg; i++) {
      a = 0 - 0.25 * Math.PI * (i / seg);
      pts.push({ u: h - c + Math.cos(a) * c, v: -h + c + Math.sin(a) * c });
    }
    return pts;
  }

  /* Convert icon / person markup stroke widths to screen pixels scaled by --isw. */
  function strokeScale(markup, sizePx) {
    const isw = clamp(sizePx / 30, 0.62, 1.25).toFixed(3);
    const out = markup.replace(/<([a-zA-Z]+)([^>]*?)\/>/g, function (m, tag, attrs) {
      let extra = "";
      const mAttr = attrs.match(/\sstroke-width="([\d.]+)"/);
      if (mAttr) {
        attrs = attrs.replace(mAttr[0], "");
        extra = "stroke-width:calc(" + mAttr[1] + "px * var(--isw))";
      }
      if (/style="/.test(attrs)) {
        attrs = attrs.replace(/style="([^"]*)"/, function (mm, st) {
          st = st.replace(/stroke-width:\s*([\d.]+)(?:px)?/g, function (m2, n) {
            return "stroke-width:calc(" + n + "px * var(--isw))";
          });
          if (!/vector-effect/.test(st)) st += ";vector-effect:non-scaling-stroke";
          return 'style="' + st + (extra ? ";" + extra : "") + '"';
        });
      } else if (extra) {
        attrs += ' style="' + extra + '"';
      }
      return "<" + tag + attrs + "/>";
    });
    return '<g class="iso-icon" style="--isw:' + isw + '">' + out + "</g>";
  }

  function nodePalette(n) {
    let base;
    if (n.color) base = n.color;
    else base = IC[TYPE_TINT[n.type] || TILE_PALETTE[hashStr(n.id) % TILE_PALETTE.length]] || IC.sky;
    if (n.down) base = mixHex(base, "#bfc6cd", 0.72);
    return { top: shade(base, 0.30), left: shade(base, 0.05), right: shade(base, -0.10) };
  }

  function personPalette(n) {
    const h = hashStr(n.id);
    const idx = n.idx || 0;
    const shirtKey = SHIRTS[n.shirt] ? n.shirt : SHIRT_KEYS[(h + idx) % SHIRT_KEYS.length];
    const shirt = SHIRTS[shirtKey];
    const discHex = IC[DISC_BY_SHIRT[shirtKey] || "sky"];
    if (n.down) return { shirtKey: shirtKey, shirt: mixHex(shirt, "#c3c9cf", 0.6), discTop: "#e7eaed", discSide: "#cfd5db" };
    return { shirtKey: shirtKey, shirt: shirt, discTop: shade(discHex, 0.46), discSide: shade(discHex, 0.04) };
  }

  /* ---------- isometric slab (rounded tile block) ---------- */
  function blockMarkup(n, k) {
    const s = n.scale, sx = n.sx, sy = n.sy;
    const h = SLAB_H * s, r = SLAB_R * s, H = SLAB_TH * k * s;
    const ic = nodePalette(n);
    const fp = frontOutline(h, r, 5);
    const full = rrPoly(h, r, 5);
    const pr = function (p, up) {
      return { x: sx + (p.u - p.v) * k, y: sy + (p.u + p.v) * k * ISO_Y - (up || 0) };
    };
    const baseF = fp.map(function (p) { return pr(p, 0); });
    const topF = fp.map(function (p) { return pr(p, H); });
    const topAll = full.map(function (p) { return pr(p, H); });
    const shadow = full.map(function (p) { return pr(p, 0); }).map(function (p) {
      return { x: p.x + 0.24 * k * s, y: p.y + 0.10 * k * s };
    });
    let apex = 0, best = -1e9;
    for (let i = 0; i < fp.length; i++) {
      const v = fp[i].u + fp[i].v;
      if (v > best) { best = v; apex = i; }
    }
    const leftPoly = baseF.slice(0, apex + 1).concat(topF.slice(0, apex + 1).reverse());
    const rightPoly = baseF.slice(apex).concat(topF.slice(apex).reverse());
    let g = "";
    g += '<path d="' + pathFromPts(shadow, true) + '" fill="#2a2d35" opacity="0.12"/>';
    g += '<path d="' + pathFromPts(leftPoly, true) + '" fill="' + ic.left + '" stroke="' + IC.ink + '" stroke-width="2.2" stroke-linejoin="round"/>';
    g += '<path d="' + pathFromPts(rightPoly, true) + '" fill="' + ic.right + '" stroke="' + IC.ink + '" stroke-width="2.2" stroke-linejoin="round"/>';
    g += '<path d="' + pathFromPts(topAll, true) + '" fill="' + ic.top + '" stroke="' + IC.ink + '" stroke-width="2.4" stroke-linejoin="round"/>';
    /* top-face sheen */
    g += '<path d="' + pathFromPts([{ x: sx - 0.42 * k * s, y: sy - H - 0.28 * k * s }, { x: sx - 0.06 * k * s, y: sy - H - 0.48 * k * s }], false) + '" stroke="#ffffff" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round" fill="none"/>';
    const Kic = 0.62 * k * s;
    g += '<g transform="translate(' + sx.toFixed(1) + ' ' + (sy - H + 0.10 * Kic).toFixed(1) + ') scale(' + Kic.toFixed(2) + ')">' + strokeScale(iconMarkup(n.type), Kic) + "</g>";
    n.iconK = Kic;
    n.slabH = H;
    n.iconTopY = sy - H + 0.10 * Kic - 1.74 * Kic;
    n.topY = sy - H - 0.92 * k * s;
    n.frontY = sy + 0.92 * k * s;
    n.tone = { halo: shade(ic.top, -0.05) };
    return g;
  }

  /* ---------- round puck (consistent hashing nodes) ---------- */
  function puckMarkup(n, k) {
    const s = n.scale, sx = n.sx, sy = n.sy;
    const rd = PUCK_R * s, rx = rd * 1.4142 * k, ry = rx * ISO_Y, H = 0.17 * k * s;
    const ic = nodePalette(n);
    let g = "";
    g += '<ellipse cx="' + (sx + 0.20 * k * s).toFixed(1) + '" cy="' + (sy + 0.12 * k * s).toFixed(1) + '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" fill="#2a2d35" opacity=".12"/>';
    g += '<path d="M' + (sx - rx).toFixed(1) + " " + (sy - H).toFixed(1) + " V" + sy.toFixed(1) + " A" + rx.toFixed(1) + " " + ry.toFixed(1) + " 0 0 0 " + (sx + rx).toFixed(1) + " " + sy.toFixed(1) + " V" + (sy - H).toFixed(1) + " Z" + '" fill="' + ic.right + '" stroke="' + IC.ink + '" stroke-width="2.2" stroke-linejoin="round"/>';
    g += '<ellipse cx="' + sx.toFixed(1) + '" cy="' + (sy - H).toFixed(1) + '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" fill="' + ic.top + '" stroke="' + IC.ink + '" stroke-width="2.4"/>';
    g += '<ellipse cx="' + sx.toFixed(1) + '" cy="' + (sy - H).toFixed(1) + '" rx="' + (rx * 0.78).toFixed(1) + '" ry="' + (ry * 0.78).toFixed(1) + '" fill="none" stroke="' + IC.ink + '" stroke-opacity=".16" stroke-width="1.6" stroke-dasharray="3 5"/>';
    const Kic = 0.56 * k * s;
    g += '<g transform="translate(' + sx.toFixed(1) + " " + (sy - H + 0.12 * Kic).toFixed(1) + ") scale(" + Kic.toFixed(2) + ')">' + strokeScale(iconMarkup(n.type), Kic) + "</g>";
    n.iconK = Kic;
    n.slabH = H;
    n.iconTopY = sy - H + 0.12 * Kic - 1.74 * Kic;
    n.topY = sy - H - ry;
    n.frontY = sy + ry;
    n.tone = { halo: shade(ic.top, -0.05) };
    return g;
  }

  /* ---------- person standing on a pastel disc ---------- */
  function figureMarkupSvg(n, k) {
    const s = n.scale, sx = n.sx, sy = n.sy;
    const pal = personPalette(n);
    const rd = FIG_R * s, rx = rd * 1.4142 * k, ry = rx * ISO_Y, Hd = 0.14 * k * s;
    let g = "";
    g += '<ellipse cx="' + (sx + 0.18 * k * s).toFixed(1) + '" cy="' + (sy + 0.11 * k * s).toFixed(1) + '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" fill="#2a2d35" opacity=".11"/>';
    g += '<path d="M' + (sx - rx).toFixed(1) + " " + (sy - Hd).toFixed(1) + " V" + sy.toFixed(1) + " A" + rx.toFixed(1) + " " + ry.toFixed(1) + " 0 0 0 " + (sx + rx).toFixed(1) + " " + sy.toFixed(1) + " V" + (sy - Hd).toFixed(1) + " Z" + '" fill="' + pal.discSide + '" stroke="' + IC.ink + '" stroke-width="2.2" stroke-linejoin="round"/>';
    g += '<ellipse cx="' + sx.toFixed(1) + '" cy="' + (sy - Hd).toFixed(1) + '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" fill="' + pal.discTop + '" stroke="' + IC.ink + '" stroke-width="2.4"/>';
    const Kf = 0.70 * k * s;
    const fig = figureMarkup(n.figure || "reader", { id: n.id, shirt: pal.shirtKey, skin: n.skin, hair: n.hair }, (n.idx || 0) + 1);
    g += '<g transform="translate(' + sx.toFixed(1) + " " + (sy - Hd + 0.10 * k * s).toFixed(1) + ") scale(" + Kf.toFixed(2) + ')">' + strokeScale(fig, Kf) + "</g>";
    n.iconK = Kf;
    n.slabH = Hd;
    n.iconTopY = sy - Hd - 2.52 * Kf;
    n.topY = sy - Hd - ry;
    n.frontY = sy + ry;
    n.discRx = rx;
    n.discRy = ry;
    n.tone = { halo: IC.orange };
    return g;
  }

  function crownSvg(n, k) {
    const s = n.scale, Kc = 0.36 * k * s;
    return '<g transform="translate(' + n.sx.toFixed(1) + " " + (n.iconTopY + 4).toFixed(1) + ") rotate(-7) scale(" + Kc.toFixed(2) + ')">' + strokeScale(crownMarkup(), 30) + "</g>";
  }

  /* state sticker near the top-right of the icon */
  function stateSvg(n, k) {
    const s = n.scale;
    const cx = n.sx + 0.60 * k * s, cy = n.iconTopY + 0.30 * k * s;
    const r = Math.max(8, 0.20 * k * s);
    let g = "";
    if (n.state === "down") {
      g += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + IC.red + '" stroke="' + IC.ink + '" stroke-width="2"/>';
      g += '<path d="M' + (cx - r * 0.4).toFixed(1) + " " + (cy - r * 0.4).toFixed(1) + " L" + (cx + r * 0.4).toFixed(1) + " " + (cy + r * 0.4).toFixed(1) + " M" + (cx + r * 0.4).toFixed(1) + " " + (cy - r * 0.4).toFixed(1) + " L" + (cx - r * 0.4).toFixed(1) + " " + (cy + r * 0.4).toFixed(1) + '" stroke="#fff" stroke-width="2.8" stroke-linecap="round" fill="none"/>';
    } else if (n.state === "new") {
      g += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + IC.green + '" stroke="' + IC.ink + '" stroke-width="2"/>';
      g += '<path d="M' + cx.toFixed(1) + " " + (cy - r * 0.45).toFixed(1) + " V" + (cy + r * 0.45).toFixed(1) + " M" + (cx - r * 0.45).toFixed(1) + " " + cy.toFixed(1) + " H" + (cx + r * 0.45).toFixed(1) + '" stroke="#fff" stroke-width="2.8" stroke-linecap="round" fill="none"/>';
    } else if (n.state === "ok") {
      g += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + IC.green + '" stroke="' + IC.ink + '" stroke-width="2"/>';
      g += '<path d="M' + (cx - r * 0.42).toFixed(1) + " " + (cy + 0.02 * r).toFixed(1) + " L" + (cx - r * 0.1).toFixed(1) + " " + (cy + r * 0.32).toFixed(1) + " L" + (cx + r * 0.44).toFixed(1) + " " + (cy - r * 0.32).toFixed(1) + '" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
    }
    if (n.state === "leader" || n.crown) g += crownSvg(n, k);
    return g;
  }

  /* ground halo ring under active nodes */
  function haloMarkup(n, k) {
    const s = n.scale;
    let rx, ry;
    if (n.isFigure) { rx = n.discRx * 1.22; ry = n.discRy * 1.22; }
    else if (n.shape === "puck") { rx = PUCK_R * s * 1.4142 * k * 1.2; ry = rx * ISO_Y; }
    else { rx = SLAB_H * s * 1.4142 * k * 1.22; ry = rx * ISO_Y; }
    return '<ellipse class="iso-halo" cx="' + n.sx.toFixed(1) + '" cy="' + n.sy.toFixed(1) + '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" fill="none" stroke="' + (n.haloTone === "green" ? "#2fbf71" : "#ff8a3d") + '" stroke-width="4"/>';
  }

  /* ============================================================
     Polyline helpers (packets, arcs, offsets, arrowheads)
     ============================================================ */
  function polyMetrics(pts) {
    if (pts._len == null) {
      const lens = [0];
      let total = 0;
      for (let i = 1; i < pts.length; i++) {
        total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        lens.push(total);
      }
      pts._lens = lens;
      pts._len = total || 1;
    }
    return pts;
  }
  function pointOnPoly(pts, t) {
    polyMetrics(pts);
    const total = pts._len, lens = pts._lens;
    const target = clamp(t, 0, 1) * total;
    let i = 1;
    while (i < lens.length - 1 && lens[i] < target) i++;
    const seg = Math.max(1e-6, lens[i] - lens[i - 1]);
    const f = clamp((target - lens[i - 1]) / seg, 0, 1);
    return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f };
  }
  function offsetPoly(pts, d) {
    const out = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let tx = b.x - a.x, ty = b.y - a.y;
      const l = Math.hypot(tx, ty) || 1;
      tx /= l; ty /= l;
      out.push({ x: pts[i].x + ty * d, y: pts[i].y - tx * d });
    }
    return out;
  }
  function arrowAt(p, prev, size, fill, stroke, sw) {
    let tx = p.x - prev.x, ty = p.y - prev.y;
    const l = Math.hypot(tx, ty) || 1;
    tx /= l; ty /= l;
    const nx = -ty, ny = tx;
    const bx = p.x - tx * size, by = p.y - ty * size;
    const hw = size * 0.5;
    return '<path d="M' + p.x.toFixed(1) + " " + p.y.toFixed(1) +
      " L" + (bx + nx * hw).toFixed(1) + " " + (by + ny * hw).toFixed(1) +
      " L" + (bx - nx * hw).toFixed(1) + " " + (by - ny * hw).toFixed(1) +
      ' Z" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 1.5) + '" stroke-linejoin="round"' : "") + "/>";
  }
  function footRadius(n) {
    if (n.isFigure) return 1.04 * n.scale;
    if (n.shape === "puck") return 1.04 * n.scale;
    return 1.10 * n.scale;
  }
  /* approximate ground-plane circle as a screen ellipse polyline (for arcs / key paths) */
  function groundArcPts(fit, cx, cz, r, a0, a1, n) {
    n = n || 22;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * (i / n);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      pts.push({ x: fit.cx + (x - z) * fit.k, y: fit.cy + (x + z) * fit.k * ISO_Y });
    }
    return pts;
  }
  /* ring world position -> angle helper (ring centered at 0,-0.12, radius 2.22) */
  const RING_C = { x: 0, z: -0.12, r: 2.22 };

  const ROUTE_COLORS = { req: "#ff8a3d", resp: "#2fbf71", hand: "#ff8a3d" };

  /* ============================================================
     AppDiagram — public engine
     ============================================================ */
  const AppDiagram = {
    mode: null,
    stage: null,
    paused: false,
    speed: 1,
    time: 0,

    _W: 0, _H: 0, _pan: { x: 0, y: 0 },
    _panItems: [], _labels: [], _beads: [], _obstacles: [],
    _svg: null, _overlay: null, _world: null, _packetsLayer: null,
    _raf: null, _lastTs: 0, _ro: null, _roRaf: null, _drag: null, _panBound: null,
    _scene: null, _step: null, _lesson: null, _ctx: null, _heroPhase: -1,

    /* ---------- projection ---------- */
    _project: function (x, z, y) {
      const k = this._fit.k;
      return {
        x: this._fit.cx + (x - z) * k,
        y: this._fit.cy + (x + z) * k * ISO_Y - (y || 0) * k * YS
      };
    },
    _screen: function (x, z, y) {
      const p = this._project(x, z, y || 0);
      return { x: p.x, y: p.y };
    },

    /* ---------- overlay: labels, chips, layout ---------- */
    _addLabel: function (node, opts) {
      const el = document.createElement("div");
      el.className = "clay-label" + (opts.compact ? " is-compact" : "") + (opts.cls ? " " + opts.cls : "");
      const badge = opts.badge ? '<span class="clay-badge is-' + (opts.badgeTone || "ink") + '">' + esc(opts.badge) + "</span>" : "";
      el.innerHTML = "<strong>" + esc(opts.title) + badge + "</strong>" + (opts.sub ? "<small>" + esc(opts.sub) + "</small>" : "");
      if (opts.hidden) el.style.display = "none";
      this._overlay.appendChild(el);
      node.labelEl = el;
      const item = { el: el, w: 0, h: 0, bx: opts.bx, by: opts.by, mode: opts.mode || "center", kind: "label", nodeId: node.id, hidden: !!opts.hidden, alt: opts.alt || null };
      this._panItems.push(item);
      if (!opts.hidden) this._labels.push(item);
      node.labelItem = item;
      return item;
    },
    _addChip: function (spec) {
      const el = document.createElement("div");
      el.className = "clay-chip" + (spec.tone ? " is-" + spec.tone : "") + (spec.mini ? " is-mini" : "") + (spec.big ? " is-lead" : "");
      el.textContent = spec.text;
      this._overlay.appendChild(el);
      const item = { el: el, w: 0, h: 0, bx: spec.bx, by: spec.by, mode: spec.mode || "center", kind: "chip", hidden: !!spec.hidden };
      this._panItems.push(item);
      return item;
    },
    _addCallout: function (text) {
      const el = document.createElement("div");
      el.className = "clay-callout";
      el.textContent = text;
      this._overlay.appendChild(el);
      this._calloutEl = el;
      return el;
    },
    _addViewTools: function () {
      const wrap = document.createElement("div");
      wrap.className = "clay-view-tools";
      wrap.innerHTML = '<span class="clay-hint">Drag to pan</span>' +
        '<button type="button" class="clay-reset" title="Reset view (double-click the scene)" aria-label="Reset view">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.6-6.3"/><path d="M3 4v5h5"/></svg><span>Reset view</span></button>';
      this._overlay.appendChild(wrap);
      const self = this;
      wrap.querySelector(".clay-reset").addEventListener("click", function (e) {
        e.stopPropagation();
        self.resetView();
      });
    },
    _measure: function () {
      for (let i = 0; i < this._panItems.length; i++) {
        const it = this._panItems[i];
        if (it.hidden) continue;
        if (!it.w || !it.h) {
          it.w = it.el.offsetWidth || Math.max(48, it.el.textContent.length * 6.2);
          it.h = it.el.offsetHeight || 26;
        }
      }
    },
    _layoutOverlay: function () {
      const W = this._W, H = this._H, px = this._pan.x, py = this._pan.y;
      if (!W || !H) return;
      const items = this._panItems;
      this._measure();
      const hero = this.mode === "hero";
      let topS = hero ? 38 : 44, botS = hero ? 6 : 46, sideS = 5;
      const obsTop = this._obstacles || [];
      for (let o = 0; o < obsTop.length; o++) topS = Math.max(topS, obsTop[o].y + obsTop[o].h + 7);
      const boxes = [];
      const nrects = this._nodeRects || [];
      const hitScore = function (bx, by, bw, bh, selfId) {
        let sc = 0;
        for (let r = 0; r < nrects.length; r++) {
          const nr = nrects[r];
          if (nr.id === selfId) continue;
          const ox = Math.min(bx + bw, nr.x + px + nr.w) - Math.max(bx, nr.x + px);
          const oy = Math.min(by + bh, nr.y + py + nr.h) - Math.max(by, nr.y + py);
          if (ox > 2 && oy > 2) sc += Math.min(ox, oy) + 4;
        }
        return sc;
      };
      const placeAlt = function (alt, w, h, mode) {
        const acx = alt.bx + px, acy = alt.by + py;
        if (mode === "top") return { x: acx - w / 2, y: acy };
        if (mode === "bottom") return { x: acx - w / 2, y: acy - h };
        if (mode === "left") return { x: acx, y: acy - h / 2 };
        if (mode === "right") return { x: acx - w, y: acy - h / 2 };
        return { x: acx - w / 2, y: acy - h / 2 };
      };
      for (let i = 0; i < items.length; i++) {
        const it = items[i], w = it.w, h = it.h;
        if (it.hidden) continue;
        const cx = it.bx + px, cy = it.by + py;
        let left, top;
        if (it.mode === "top") { left = cx - w / 2; top = cy; }
        else if (it.mode === "bottom") { left = cx - w / 2; top = cy - h; }
        else if (it.mode === "left") { left = cx; top = cy - h / 2; }
        else if (it.mode === "right") { left = cx - w; top = cy - h / 2; }
        else { left = cx - w / 2; top = cy - h / 2; }
        const box = { it: it, x: left, y: top, w: w, h: h };
        if (it.kind === "label") {
          box.x = clamp(box.x, sideS, Math.max(sideS, W - w - sideS));
          box.y = clamp(box.y, topS, Math.max(topS, H - h - botS));
          /* if the label lands on a neighbouring node, try its alternate anchor (below <-> above) */
          if (it.alt && nrects.length) {
            const s1 = hitScore(box.x, box.y, w, h, it.nodeId);
            if (s1 > 0) {
              const p2 = placeAlt(it.alt, w, h, it.alt.mode);
              const ax = clamp(p2.x, sideS, Math.max(sideS, W - w - sideS));
              const ay = clamp(p2.y, topS, Math.max(topS, H - h - botS));
              const s2 = hitScore(ax, ay, w, h, it.nodeId);
              if (s2 < s1) { box.x = ax; box.y = ay; box.flipped = true; }
            }
          }
          boxes.push(box);
        } else {
          box.x = clamp(box.x, 3, Math.max(3, W - w - 3));
          box.y = clamp(box.y, 3, Math.max(3, H - h - 3));
        }
        it._box = box;
      }
      /* relax label-label overlaps by sliding vertically */
      const relaxLabels = function (passes) {
        for (let pass = 0; pass < passes; pass++) {
          let moved = false;
          for (let i = 0; i < boxes.length; i++) {
            for (let j = i + 1; j < boxes.length; j++) {
              const a = boxes[i], b = boxes[j], pad = 5;
              if (a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y) {
                const overlap = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + pad;
                const aFirst = (a.y + a.h / 2) <= (b.y + b.h / 2);
                const up = aFirst ? a : b, dn = aFirst ? b : a;
                up.y -= overlap / 2; dn.y += overlap / 2;
                moved = true;
              }
            }
          }
          for (let k = 0; k < boxes.length; k++) {
            boxes[k].y = clamp(boxes[k].y, topS, Math.max(topS, H - boxes[k].h - botS));
          }
          if (!moved) break;
        }
      };
      relaxLabels(7);
      /* nudge labels off neighbouring node artwork, then re-relax */
      if (nrects.length) {
        for (let pass = 0; pass < 4; pass++) {
          let touched = false;
          for (let k = 0; k < boxes.length; k++) {
            const b = boxes[k], selfId = b.it.nodeId, pad = 5;
            for (let r = 0; r < nrects.length; r++) {
              const nr = nrects[r];
              if (nr.id === selfId) continue;
              const nx = nr.x + px, ny = nr.y + py;
              const ox = Math.min(b.x + b.w, nx + nr.w + pad) - Math.max(b.x, nx - pad);
              const oy = Math.min(b.y + b.h, ny + nr.h + pad) - Math.max(b.y, ny - pad);
              if (ox <= 0 || oy <= 0) continue;
              const minY = ny - pad - b.h, maxY = ny + nr.h + pad;
              const minX = nx - pad - b.w, maxX = nx + nr.w + pad;
              const bcy = b.y + b.h / 2, ncy = ny + nr.h / 2;
              const bcx = b.x + b.w / 2, ncx = nx + nr.w / 2;
              const canUp = (minY - b.y) < 0 ? minY >= topS : true;
              const canDown = (maxY - b.y) > 0 ? maxY <= H - botS - b.h : true;
              let placed = false;
              if (bcy <= ncy) { if (canUp) { b.y = minY; placed = true; } else if (canDown) { b.y = maxY; placed = true; } }
              else { if (canDown) { b.y = maxY; placed = true; } else if (canUp) { b.y = minY; placed = true; } }
              if (!placed) {
                /* no vertical room: slide sideways the shorter way that stays in bounds */
                const leftDx = minX - b.x, rightDx = maxX - b.x;
                const optL = b.x + leftDx >= sideS, optR = b.x + rightDx + b.w <= W - sideS;
                if (optL && (!optR || bcx <= ncx)) b.x += leftDx;
                else if (optR) b.x += rightDx;
              }
              touched = true;
            }
            b.y = clamp(b.y, topS, Math.max(topS, H - b.h - botS));
            b.x = clamp(b.x, sideS, Math.max(sideS, W - b.w - sideS));
          }
          if (!touched) break;
          relaxLabels(2);
        }
      }
      /* keep labels out of the callout / hero pill band */
      const obs = this._obstacles || [];
      for (let o = 0; o < obs.length; o++) {
        const ob = obs[o];
        for (let k = 0; k < boxes.length; k++) {
          const b = boxes[k];
          if (b.x < ob.x + ob.w + 6 && b.x + b.w + 6 > ob.x && b.y < ob.y + ob.h + 6 && b.y + b.h + 6 > ob.y) {
            const below = ob.y + ob.h + 7, above = ob.y - b.h - 7;
            if (below + b.h <= H - botS) b.y = below; else b.y = Math.max(topS, above);
          }
        }
      }
      for (let i = 0; i < items.length; i++) {
        const b = items[i]._box;
        if (!b) continue;
        items[i].el.style.transform = "translate3d(" + Math.round(b.x) + "px," + Math.round(b.y) + "px,0)";
      }
    },
    _refreshObstacles: function () {
      const obs = [];
      if (this._calloutEl && this._calloutEl.offsetWidth) {
        const el = this._calloutEl, r = el.getBoundingClientRect();
        const sr = this.stage.getBoundingClientRect();
        obs.push({ x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height });
      }
      if (this._pillEl && this._pillEl.offsetWidth) {
        const el = this._pillEl, r = el.getBoundingClientRect();
        const sr = this.stage.getBoundingClientRect();
        obs.push({ x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height });
      }
      this._obstacles = obs;
    },

    /* ---------- pan ---------- */
    _applyPan: function () {
      if (this._world) this._world.setAttribute("transform", "translate(" + this._pan.x.toFixed(1) + " " + this._pan.y.toFixed(1) + ")");
      this._layoutOverlay();
    },
    _bindPan: function () {
      const svg = this._svg;
      if (!svg) return;
      const self = this;
      svg.addEventListener("pointerdown", function (e) {
        if (e.button != null && e.button !== 0) return;
        self._drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, px: self._pan.x, py: self._pan.y, moved: false };
        try { svg.setPointerCapture(e.pointerId); } catch (err) {}
      });
      svg.addEventListener("pointermove", function (e) {
        const d = self._drag;
        if (!d || e.pointerId !== d.id) return;
        const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
        if (!d.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
        d.moved = true;
        svg.classList.add("is-dragging");
        const lx = self._W * 0.42, ly = self._H * 0.36;
        self._pan.x = clamp(d.px + dx, -lx, lx);
        self._pan.y = clamp(d.py + dy, -ly, ly);
        self._applyPan();
      });
      const end = function () {
        if (!self._drag) return;
        self._drag = null;
        svg.classList.remove("is-dragging");
      };
      svg.addEventListener("pointerup", end);
      svg.addEventListener("pointercancel", end);
      svg.addEventListener("dblclick", function () { self.resetView(); });
    },

    /* ---------- edge builders ---------- */
    _edgePts: function (a, b, def) {
      const k = this._fit.k;
      const bend = def.bend || 0;
      const dx = b.x - a.x, dz = b.z - a.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      const cx = mx + (dz / dist) * bend * dist * 0.5;
      const cz = mz + (-dx / dist) * bend * dist * 0.5;
      const N = 36, raw = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, u = 1 - t;
        raw.push({ x: u * u * a.x + 2 * u * t * cx + t * t * b.x, z: u * u * a.z + 2 * u * t * cz + t * t * b.z });
      }
      const rA = footRadius(a) + 0.02, rB = footRadius(b) + 0.02;
      let i0 = 0, i1 = N;
      while (i0 < N - 4 && Math.hypot(raw[i0].x - a.x, raw[i0].z - a.z) < rA) i0++;
      while (i1 > i0 + 4 && Math.hypot(raw[i1].x - b.x, raw[i1].z - b.z) < rB) i1--;
      const pts = [], arch = (def.lift || 0) * k * 0.22;
      for (let i = i0; i <= i1; i++) {
        const p = this._project(raw[i].x, raw[i].z, 0);
        const f = (i - i0) / Math.max(1, i1 - i0);
        pts.push({ x: p.x, y: p.y - Math.sin(Math.PI * f) * arch });
      }
      return pts;
    },
    _edgeBaseSvg: function (e) {
      const pts = e.pts;
      const n = pts.length;
      const hand = e.style === "hand";
      let g = '<g class="iso-edge" data-edge="' + e.id + '">';
      g += '<path d="' + pathFromPts(pts, false) + '" fill="none" stroke="' + (hand ? "#2a2d35" : "#5a6577") + '" stroke-width="' + (hand ? 2.3 : 2.0) + '" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="' + (hand ? "7 7" : "2 8") + '" opacity="' + (hand ? 0.92 : 0.85) + '"/>';
      g += arrowAt(pts[n - 1], pts[n - 3 < 0 ? 0 : n - 3], 8, "#46505d");
      g += "</g>";
      return g;
    },
    _edgeActiveSvg: function (pts, color) {
      const n = pts.length;
      return '<g class="iso-edge-on">' +
        '<path d="' + pathFromPts(pts, false) + '" fill="none" stroke="' + color + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path class="iso-flow" d="' + pathFromPts(pts, false) + '" fill="none" stroke="#ffffff" stroke-opacity=".85" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" pathLength="100"/>' +
        arrowAt(pts[n - 1], pts[n - 3 < 0 ? 0 : n - 3], 10.5, color, IC.ink, 1.6) +
        "</g>";
    },

    /* ============================================================
       Scene setup + build pipeline
       ============================================================ */
    _prepNodes: function (ctx) {
      ctx.nodes.forEach(function (n, i) {
        n.idx = i;
        n.scale = n.scale || 1;
        n.type = n.type || (n.figure ? "user" : "server");
        n.isFigure = !!n.figure || n.type === "user";
        if (n.isFigure) { n.figure = n.figure || "reader"; n.shape = "figure"; }
        else n.shape = n.shape || "block";
        n.x = +n.x || 0;
        n.z = +n.z || 0;
        n.down = ctx.states[n.id] === "down" || !!n.down;
      });
    },
    _fitScene: function (ctx) {
      const W = this._W, H = this._H, hero = this.mode === "hero";
      const padX = hero ? 10 : (W < 560 ? 10 : 24);
      let padTop = hero ? 38 : (W < 560 ? 54 : 58);
      if (ctx.callout) padTop = Math.max(padTop, W < 700 ? 80 : 92);
      const padBot = hero ? 10 : (W < 560 ? 48 : 52);
      let minU = 1e9, maxU = -1e9, minV = 1e9, maxV = -1e9;
      ctx.nodes.forEach(function (n) {
        const s = n.scale;
        let hw, top, bot;
        if (n.isFigure) { hw = 1.25 * s; top = 2.0 * s; bot = 0.92 * s; }
        else if (n.shape === "puck") { hw = 1.42 * s; top = 1.72 * s; bot = 1.14 * s; }
        else { hw = 1.80 * s; top = 1.62 * s; bot = 1.06 * s; }
        const u = n.x - n.z, v = (n.x + n.z) * ISO_Y;
        if (u - hw < minU) minU = u - hw;
        if (u + hw > maxU) maxU = u + hw;
        if (v - top < minV) minV = v - top;
        if (v + bot > maxV) maxV = v + bot;
      });
      const spanU = Math.max(0.6, maxU - minU), spanV = Math.max(0.6, maxV - minV);
      const availW = Math.max(60, W - padX * 2), availH = Math.max(60, H - padTop - padBot);
      let k = Math.min(availW / spanU, availH / spanV);
      k = clamp(k, 10, 150);
      if (hero) k = Math.min(k, 42);
      const cx = padX + availW / 2 - k * (minU + maxU) / 2;
      const cy = padTop + availH / 2 - k * (minV + maxV) / 2;
      this._fit = { k: k, cx: cx, cy: cy };
    },
    _routeFor: function (scene, key) {
      if (!scene || key == null) return [];
      const routes = scene.routes || {};
      if (routes[key]) {
        const ent = routes[key];
        if (Array.isArray(ent) && ent.length === 2 && typeof ent[0] === "string" && typeof ent[1] === "number") return [[ent[0], ent[1]]];
        if (Array.isArray(ent) && ent.length && Array.isArray(ent[0])) return ent.map(function (p) { return [p[0], p[1]]; });
      }
      const edges = scene.edges || [], nodes = scene.nodes || [];
      let i;
      for (i = 0; i < edges.length; i++) if (edges[i].id === key) return [[edges[i].id, 1]];
      for (i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (e.from + "-" + e.to === key) return [[e.id, 1]];
        if (e.to + "-" + e.from === key) return [[e.id, -1]];
      }
      /* BFS fallback: key is "<nodeA>-<nodeB>" possibly through intermediate nodes */
      const ids = {};
      nodes.forEach(function (n) { ids[n.id] = true; });
      edges.forEach(function (e) { ids[e.from] = true; ids[e.to] = true; });
      const sKey = String(key);
      let src = null, dst = null;
      for (i = 1; i < sKey.length - 1; i++) {
        if (sKey[i] === "-") {
          const a = sKey.slice(0, i), b = sKey.slice(i + 1);
          if (ids[a] && ids[b]) { src = a; dst = b; break; }
        }
      }
      if (!src || !dst) return [];
      const adj = {};
      edges.forEach(function (e) {
        (adj[e.from] = adj[e.from] || []).push({ to: e.to, edge: e.id, dir: 1 });
        (adj[e.to] = adj[e.to] || []).push({ to: e.from, edge: e.id, dir: -1 });
      });
      const prev = {}; prev[src] = null;
      const queue = [src];
      while (queue.length) {
        const cur = queue.shift();
        if (cur === dst) break;
        (adj[cur] || []).forEach(function (n) {
          if (!(n.to in prev)) { prev[n.to] = { from: cur, edge: n.edge, dir: n.dir }; queue.push(n.to); }
        });
      }
      if (!(dst in prev)) return [];
      const path = [];
      let cur = dst;
      while (prev[cur]) { path.unshift([prev[cur].edge, prev[cur].dir]); cur = prev[cur].from; }
      return path;
    },
    _setupStandard: function (ctx) {
      const scene = this._scene || {}, step = this._step || {};
      ctx.nodes = (scene.nodes || []).map(function (n) { return Object.assign({}, n); });
      ctx.edges = (scene.edges || []).map(function (e) { return Object.assign({}, e); });
      const seen = {};
      const addRoute = function (pair) {
        const k = pair[0] + "|" + pair[1] + "|" + (pair[2] || "");
        if (seen[k]) return;
        seen[k] = true;
        ctx.routes.push({ edgeId: pair[0], dir: pair[1] });
      };
      ((step && step.active) || []).forEach(function (key) {
        AppDiagram._routeFor(scene, key).forEach(addRoute);
      });
      const states = (step && step.states) || {};
      Object.keys(states).forEach(function (id) { ctx.states[id] = states[id]; });
    },
    _buildRouteArtifacts: function (ctx) {
      const routes = ctx.routes || [];
      const activeNodes = ctx.activeNodes || {};
      const haloTone = ctx.haloTone || {};
      const byEdge = {};
      ctx.edgeMap = {};
      ctx.edges.forEach(function (e) { ctx.edgeMap[e.id] = e; });
      routes.forEach(function (r) {
        const e = ctx.edgeMap[r.edgeId];
        if (!e || !e.pts || e.hidden) return;
        (byEdge[e.id] = byEdge[e.id] || []).push(r);
        const origin = r.dir >= 0 ? e.a : e.b;
        const dest = r.dir >= 0 ? e.b : e.a;
        if (r.dir === 0) return;
        if (origin) activeNodes[origin.id] = true;
        if (dest) {
          activeNodes[dest.id] = true;
          haloTone[dest.id] = r.dir > 0 ? "orange" : "green";
        }
        if (origin && !haloTone[origin.id]) haloTone[origin.id] = "orange";
      });
      ctx.activeNodes = activeNodes;
      ctx.haloTone = haloTone;
      let edgesOn = "";
      const beads = [];
      Object.keys(byEdge).forEach(function (eid) {
        const list = byEdge[eid], edge = ctx.edgeMap[eid];
        const multi = list.length > 1;
        list.forEach(function (r) {
          if (r.overlay === false) return;
          const dir = r.dir > 0 ? 1 : -1;
          const color = r.color || (dir > 0 ? ROUTE_COLORS.req : ROUTE_COLORS.resp);
          let pts = edge.pts;
          if (multi || r.offset) pts = offsetPoly(edge.pts, r.offset != null ? r.offset : (dir > 0 ? 4.5 : -4.5));
          edgesOn += AppDiagram._edgeActiveSvg(pts, color);
          if (r.beads === false) return;
          const len = polyMetrics(pts)._len;
          const dur = clamp(len / (150 * (r.speed || 1)), 0.8, 2.3);
          const count = r.count || (len > 300 ? 3 : 2);
          for (let i = 0; i < count; i++) {
            beads.push({
              pts: pts, mode: "loop", dur: dur * (r.durScale || 1),
              offset: (r.phase || 0) + i / count, reverse: dir < 0,
              el: '<g class="iso-packet">' + packetSvg(color) + "</g>"
            });
          }
        });
      });
      ctx.edgesOnSvg = edgesOn;
      ctx.beads = (ctx.beads || []).concat(beads);
    },

    _rebuild: function () {
      const stage = this.stage;
      if (!stage || !this._scene) return;
      const W = Math.max(140, Math.round(stage.clientWidth || 640));
      const H = Math.max(110, Math.round(stage.clientHeight || 360));
      this._W = W;
      this._H = H;
      stage.classList.add("clay-stage");
      stage.innerHTML = "";
      this._panItems = [];
      this._labels = [];
      this._obstacles = [];
      this._beads = [];
      this._calloutEl = null;
      this._pillEl = null;
      this._heroEdgeEls = null;
      this._heroPhase = -1;
      this._drag = null;
      this._nodeRects = [];

      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "clay-canvas iso-svg" + (this.paused ? " is-paused" : ""));
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", this.mode === "hero"
        ? "Animated 2D isometric illustration of a browser request travelling through DNS, a web server and a database"
        : "2D isometric diagram of " + ((this._scene && this._scene.id) || "the system"));
      stage.appendChild(svg);
      const overlay = document.createElement("div");
      overlay.className = "clay-overlay";
      stage.appendChild(overlay);
      this._svg = svg;
      this._overlay = overlay;

      const ctx = {
        isHero: this.mode === "hero", nodes: [], edges: [], routes: [],
        states: {}, labels: {}, labelBadges: {}, crown: {},
        ground: "", over: "", extras: [], chips: [], callout: null, pill: null, beads: []
      };
      this._ctx = ctx;
      const special = this._scene.special || (["ring", "cap", "consensus", "hero"].indexOf(this._scene.id) !== -1 ? this._scene.id : null);
      if (this.mode === "hero" || special === "hero") this._setupHero(ctx);
      else if (special === "ring") this._setupRing(ctx);
      else if (special === "cap") this._setupCap(ctx);
      else if (special === "consensus") this._setupConsensus(ctx);
      else this._setupStandard(ctx);

      this._prepNodes(ctx);
      this._fitScene(ctx);
      const k = this._fit.k;
      const nodeById = {};
      ctx.nodes.forEach(function (n) {
        nodeById[n.id] = n;
        n.state = ctx.states[n.id] || null;
        const p = AppDiagram._project(n.x, n.z, 0);
        n.sx = p.x;
        n.sy = p.y;
      });
      ctx.edges.forEach(function (e) {
        e.a = nodeById[e.from] || null;
        e.b = nodeById[e.to] || null;
        if (e.a && e.b && !e.pts) e.pts = AppDiagram._edgePts(e.a, e.b, e);
      });
      if (ctx.postEdges) ctx.postEdges(ctx);
      this._buildRouteArtifacts(ctx);

      /* ---- SVG: background + grid ---- */
      let worldHtml = gridMarkup(this._fit);
      worldHtml += '<g class="iso-ground">' + (ctx.ground || "") + "</g>";
      let edgesHtml = "";
      ctx.edges.forEach(function (e) {
        if (!e.pts || e.hidden) return;
        edgesHtml += AppDiagram._edgeBaseSvg(e);
      });
      if (ctx.extraEdgesSvg) edgesHtml += ctx.extraEdgesSvg;
      if (ctx.edgeOver) edgesHtml += ctx.edgeOver;
      edgesHtml += ctx.edgesOnSvg || "";
      worldHtml += edgesHtml;

      /* ---- SVG: depth-sorted nodes + extra props ---- */
      const depthItems = [], order0 = ctx.extras.length;
      ctx.nodes.forEach(function (n, i) {
        let m = "";
        n.haloTone = ctx.haloTone[n.id] || "orange";
        if (n.isFigure) {
          const fm = figureMarkupSvg(n, k);
          if (ctx.activeNodes[n.id]) m += haloMarkup(n, k);
          m += fm;
        } else {
          if (ctx.activeNodes[n.id]) m += haloMarkup(n, k);
          m += n.shape === "puck" ? puckMarkup(n, k) : blockMarkup(n, k);
        }
        m += stateSvg(n, k);
        depthItems.push({ depth: n.x + n.z + (n.depthBias || 0), order: order0 + i, svg: '<g class="iso-node' + (n.state ? " is-" + n.state : "") + (ctx.idle && ctx.idle[n.id] ? " is-idle" : "") + '" data-node="' + n.id + '">' + m + "</g>" });
      });
      ctx.extras.forEach(function (x, i) {
        depthItems.push({ depth: x.depth, order: i, svg: typeof x.svg === "function" ? x.svg() : x.svg });
      });
      depthItems.sort(function (a, b) { return a.depth - b.depth || a.order - b.order; });
      depthItems.forEach(function (d) { worldHtml += d.svg; });
      worldHtml += '<g class="iso-over">' + (ctx.over || "") + "</g>";

      /* screen-space footprints used to keep pill labels off neighbouring artwork */
      this._nodeRects = ctx.nodes.map(function (n) {
        const s = n.scale, kk = AppDiagram._fit.k;
        let hw, top, bot;
        if (n.isFigure) { hw = 1.22 * kk * s; top = 1.92 * kk * s; bot = 0.70 * kk * s; }
        else if (n.shape === "puck") { hw = 1.30 * kk * s; top = 1.08 * kk * s; bot = 0.76 * kk * s; }
        else { hw = 1.60 * kk * s; top = 1.42 * kk * s; bot = 0.94 * kk * s; }
        return { id: n.id, x: n.sx - hw, y: n.sy - top, w: hw * 2, h: top + bot };
      });

      /* ---- SVG: packets / timed beads ---- */
      const beads = ctx.beads || [];
      let beadsHtml = "";
      beads.forEach(function (b, i) {
        beadsHtml += b.el.replace("<g", '<g data-bead="' + i + '"');
      });
      worldHtml += '<g class="iso-packets">' + beadsHtml + "</g>";

      svg.innerHTML = bgMarkup(this._scene, W, H) + '<g class="iso-world">' + worldHtml + "</g>";
      this._world = svg.querySelector(".iso-world");
      this._beads = beads.map(function (b, i) {
        b.el = svg.querySelector('[data-bead="' + i + '"]');
        if (b.el) { b.el.setAttribute("opacity", "0"); b.el.setAttribute("transform", "translate(-999 -999)"); }
        return b;
      });

      /* ---- HTML overlay: callout, pill, tools, labels, chips ---- */
      if (ctx.callout) this._addCallout(ctx.callout);
      if (ctx.pill) {
        const pill = document.createElement("div");
        pill.className = "clay-hero-pill";
        pill.innerHTML = "<i></i><span>" + esc(ctx.pill) + "</span>";
        overlay.appendChild(pill);
        this._pillEl = pill;
      }
      if (!ctx.isHero) this._addViewTools();

      ctx.nodes.forEach(function (n) {
        const lo = ctx.labels[n.id] || {};
        const title = lo.title != null ? lo.title : (n.label != null ? n.label : n.id);
        const sub = lo.sub != null ? lo.sub : (n.sub || "");
        let badge = lo.badge || null, badgeTone = lo.badgeTone || "ink";
        const lb = ctx.labelBadges[n.id];
        if (lb) { badge = lb.text; badgeTone = lb.tone || "ink"; }
        else if (!badge) {
          if (n.state === "down") { badge = "down"; badgeTone = "red"; }
          else if (n.state === "new") { badge = "new"; badgeTone = "green"; }
          else if (n.state === "leader" && String(title).toLowerCase() !== "leader") { badge = "leader"; badgeTone = "gold"; }
        }
        const cls = [];
        if (n.state) cls.push("is-" + n.state);
        if (ctx.activeNodes[n.id]) cls.push("is-active");
        if (ctx.idle && ctx.idle[n.id]) cls.push("is-muted");
        if (lo.cls) cls.push(lo.cls);
        const anchor = AppDiagram._labelAnchor(n, k);
        AppDiagram._addLabel(n, {
          title: title, sub: sub, badge: badge, badgeTone: badgeTone,
          compact: !!(lo.compact || n.compact), cls: cls.join(" "),
          bx: anchor.bx, by: anchor.by, mode: anchor.mode, alt: anchor.alt || null, hidden: !!lo.hidden
        });
      });
      ctx.chips.forEach(function (c) {
        if (c.world) {
          const p = AppDiagram._project(c.world.x, c.world.z, 0);
          c.bx = p.x + (c.dx || 0);
          c.by = p.y + (c.dy || 0);
        }
        AppDiagram._addChip(c);
      });
      this._refreshObstacles();
      this._layoutOverlay();

      if (!ctx.isHero) this._bindPan();
      if (ctx.isHero) {
        this._heroEdgeEls = {};
        Array.prototype.forEach.call(svg.querySelectorAll("[data-hero-edge]"), function (el) {
          AppDiagram._heroEdgeEls[el.getAttribute("data-hero-edge")] = el;
        });
      }
      this._updateBeads();
      if (ctx.isHero) this._updateHero(true);
      this._observeResize();
      const self = this;
      if (document.fonts && document.fonts.ready && !this._fontsHooked) {
        this._fontsHooked = true;
        document.fonts.ready.then(function () {
          if (!self._svg || !self._panItems.length) return;
          self._panItems.forEach(function (it) { it.w = 0; it.h = 0; });
          self._refreshObstacles();
          self._layoutOverlay();
        });
      }
      this._startLoop();
    },

    _labelAnchor: function (n, k) {
      const s = n.scale;
      if (n.shape === "puck" || n.labelMode === "center") {
        const p = this._project(n.x + (n.labelDx || 0), n.z + (n.labelDz != null ? n.labelDz : 0), 0);
        return { bx: p.x, by: p.y - (0.86 + (n.labelY || 0)) * k * 0.6, mode: "center" };
      }
      const dx = (n.labelDx || 0) * k * 0.86;
      const below = {
        bx: n.sx + dx * 0.5,
        by: n.frontY + 9 + (n.labelDz != null ? clamp(n.labelDz, -0.5, 1.2) * k * ISO_Y * 0.9 : 0),
        mode: "top"
      };
      if (n.labelMode === "above") {
        const dz = n.labelDz != null ? n.labelDz : -1.15 * s;
        const y = n.iconTopY - 10 + ((-dz) - 1.15 * s) * k * 0.7;
        return { bx: n.sx + dx, by: y, mode: "bottom", alt: below };
      }
      return { bx: below.bx, by: below.by, mode: "top", alt: { bx: n.sx + dx, by: n.iconTopY - 10, mode: "bottom" } };
    },

    /* ============================================================
       Animation loop
       ============================================================ */
    _updateBeads: function () {
      const beads = this._beads;
      if (!beads || !beads.length) return;
      const t = this.time;
      for (let i = 0; i < beads.length; i++) {
        const b = beads[i];
        if (!b.el) continue;
        let clock = t;
        if (b.clock === "hero") clock = t % HERO_LOOP;
        let p, alpha = 1, hidden = false;
        if (b.mode === "loop") {
          p = ((clock / b.dur) + (b.offset || 0)) % 1;
          if (b.reverse) p = 1 - p;
          alpha = Math.min(1, p / 0.08, (1 - p) / 0.08);
        } else {
          let local = clock - (b.start || 0);
          if (b.every) local = ((local % b.every) + b.every) % b.every;
          if (local < 0 || local > (b.dur || 0.6)) hidden = true;
          else {
            p = clamp(local / (b.dur || 0.6), 0, 1);
            alpha = Math.min(1, p / 0.08, (1 - p) / 0.08);
          }
        }
        if (hidden) {
          if (b._shown !== false) { b.el.setAttribute("opacity", "0"); b._shown = false; }
          continue;
        }
        const pos = pointOnPoly(b.pts, p);
        b._shown = true;
        b.el.setAttribute("opacity", alpha.toFixed(2));
        b.el.setAttribute("transform", "translate(" + pos.x.toFixed(1) + " " + pos.y.toFixed(1) + ")");
      }
    },
    _tick: function (ts) {
      const self = this;
      this._raf = requestAnimationFrame(function (t) { self._tick(t); });
      if (!this._lastTs) this._lastTs = ts;
      let dt = (ts - this._lastTs) / 1000;
      this._lastTs = ts;
      dt = clamp(dt, 0, 0.05);
      if (this.paused) return;
      this.time += dt * (this.speed || 1);
      this._updateBeads();
      if (this.mode === "hero") this._updateHero(false);
    },
    _startLoop: function () {
      if (this._raf) return;
      const self = this;
      this._lastTs = 0;
      this._raf = requestAnimationFrame(function (t) { self._tick(t); });
    },
    _unobserveResize: function () {
      if (this._roRaf) { cancelAnimationFrame(this._roRaf); this._roRaf = null; }
      if (this._ro) { try { this._ro.disconnect(); } catch (e) {} this._ro = null; }
    },
    _observeResize: function () {
      this._unobserveResize();
      if (typeof ResizeObserver === "undefined" || !this.stage) return;
      const self = this;
      this._ro = new ResizeObserver(function () {
        /* defer to the next frame so the rebuild never re-enters the observer callback */
        if (self._roRaf) return;
        self._roRaf = requestAnimationFrame(function () {
          self._roRaf = 0;
          if (!self.stage || !self._svg) return;
          const w = self.stage.clientWidth, h = self.stage.clientHeight;
          if (Math.abs(w - self._W) < 2 && Math.abs(h - self._H) < 2) return;
          self._rebuild();
        });
      });
      this._ro.observe(this.stage);
    },

    /* ============================================================
       Public API
       ============================================================ */
    render: function (stepData, lesson, paused) {
      const stage = document.getElementById("diagram-stage") || document.querySelector(".diagram-stage");
      if (!stage) return;
      this.paused = !!paused;
      this.speed = this.speed || 1;
      this.mode = "scene";
      this.stage = stage;
      this._step = stepData || {};
      this._lesson = lesson || null;
      this._scene = this._sceneFor(lesson);
      this.time = 0;
      this._lastTs = 0;
      this._pan.x = 0;
      this._pan.y = 0;
      this._unobserveResize();
      this._rebuild();
    },
    renderHero: function (stage) {
      if (!stage) return;
      this.paused = false;
      this.speed = this.speed || 1;
      this.mode = "hero";
      this.stage = stage;
      this._step = null;
      this._lesson = null;
      this._scene = (typeof CLAY_SCENES !== "undefined" && CLAY_SCENES.hero) || null;
      this.time = 0;
      this._lastTs = 0;
      this._pan.x = 0;
      this._pan.y = 0;
      this._unobserveResize();
      this._rebuild();
    },
    stop: function () {
      if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
      this._unobserveResize();
      if (this.stage) this.stage.innerHTML = "";
      this._svg = null;
      this._overlay = null;
      this._world = null;
      this._ctx = null;
      this._panItems = [];
      this._labels = [];
      this._beads = [];
      this._obstacles = [];
      this._nodeRects = [];
      this._drag = null;
      this._calloutEl = null;
      this._pillEl = null;
      this._heroEdgeEls = null;
      this.stage = null;
      this.mode = null;
    },
    restart: function () {
      this.time = 0;
      this._lastTs = 0;
      if (this._ctx) {
        this._updateBeads();
        if (this.mode === "hero") { this._heroPhase = -1; this._updateHero(true); }
      }
    },
    setPaused: function (paused) {
      this.paused = !!paused;
      if (this._svg) this._svg.classList.toggle("is-paused", this.paused);
    },
    setSpeed: function (speed) {
      this.speed = Math.max(0.25, +speed || 1);
    },
    resetView: function () {
      this._pan.x = 0;
      this._pan.y = 0;
      this._applyPan();
    },
    _sceneFor: function (lesson) {
      const id = lesson && lesson.id;
      if (typeof LESSON_SCENES !== "undefined" && LESSON_SCENES[id]) return LESSON_SCENES[id];
      if (typeof CLAY_SCENES === "undefined") return null;
      const key = lesson && lesson.scene;
      if (key && CLAY_SCENES[key]) return CLAY_SCENES[key];
      if (typeof SCENE_IDS !== "undefined" && key && CLAY_SCENES[SCENE_IDS[key]]) return CLAY_SCENES[SCENE_IDS[key]];
      return CLAY_SCENES.request || CLAY_SCENES[Object.keys(CLAY_SCENES)[0]] || null;
    },

    /* ============================================================
       Hero diorama (looping on the home page)
       ============================================================ */
    _setupHero: function (ctx) {
      const scene = this._scene || {};
      ctx.nodes = (scene.nodes || []).map(function (n) { return Object.assign({}, n); });
      ctx.edges = (scene.edges || []).map(function (e) { return Object.assign({}, e); });
      ctx.pill = "LIVE REQUEST · 159 MS TOTAL";
      ctx.postEdges = function (c) {
        const em = {};
        c.edges.forEach(function (e) { em[e.id] = e; });
        c.edgeOver = ["you-dns", "you-server", "server-db"].map(function (id) {
          return '<g data-hero-edge="' + id + '" style="opacity:0">' + AppDiagram._edgeActiveSvg(em[id].pts, ROUTE_COLORS.req) + "</g>";
        }).join("");
        const bead = function (id, dir, start, dur) {
          return {
            pts: em[id].pts, mode: "timed", clock: "hero", start: start, dur: dur, reverse: dir < 0,
            el: '<g class="iso-packet">' + packetSvg(dir < 0 ? ROUTE_COLORS.resp : ROUTE_COLORS.req) + "</g>"
          };
        };
        c.beads = [
          bead("you-dns", 1, 0.10, 0.55),
          bead("you-dns", -1, 0.72, 0.55),
          bead("you-server", 1, 1.85, 0.62),
          bead("you-server", -1, 2.48, 0.62),
          bead("you-server", 1, 3.55, 0.62),
          bead("server-db", 1, 4.12, 0.5),
          bead("server-db", -1, 4.72, 0.5),
          bead("you-server", -1, 5.30, 0.62),
          bead("you-server", -1, 5.66, 0.62),
          bead("you-server", -1, 6.42, 0.62),
          bead("you-server", -1, 7.05, 0.62)
        ];
      };
    },
    _updateHero: function (force) {
      const local = this.time % HERO_LOOP;
      let phase = 0;
      for (let i = 0; i < HERO_PHASES.length; i++) {
        if (local >= HERO_PHASES[i].from && local < HERO_PHASES[i].to) { phase = i; break; }
      }
      if (!force && phase === this._heroPhase) return;
      this._heroPhase = phase;
      const P = HERO_PHASES[phase];
      if (this._heroEdgeEls) {
        const els = this._heroEdgeEls;
        Object.keys(els).forEach(function (id) { els[id].style.opacity = P.edges.indexOf(id) !== -1 ? 1 : 0; });
      }
      const wrap = this.stage && this.stage.closest ? this.stage.closest(".hero-demo") : null;
      if (wrap) {
        const cells = wrap.querySelectorAll(".hero-demo-foot > div");
        for (let i = 0; i < cells.length; i++) cells[i].classList.toggle("is-active", i === P.foot);
      }
      if (this._ctx) {
        this._ctx.nodes.forEach(function (n) {
          if (n.labelEl) n.labelEl.classList.toggle("is-active", P.nodes.indexOf(n.id) !== -1);
        });
      }
    },

    /* ============================================================
       Consistent hashing ring
       ============================================================ */
    _setupRing: function (ctx) {
      const scene = this._scene || {}, step = this._step || {};
      const title = String(step.title || "").toLowerCase();
      const steps = (this._lesson && this._lesson.steps) || [];
      const idx = Math.max(0, steps.indexOf(step));
      let mode = null;
      if (/modulo/.test(title)) mode = "modulo";
      else if (/\bleaves\b/.test(title)) mode = "leave";
      else if (/place/.test(title)) mode = "ring";
      else if (/keys belong|successor/.test(title)) mode = "keys";
      else if (/leaving|neighbor/.test(title)) mode = "leave-keys";
      else if (/joining|\bjoin\b/.test(title)) mode = "join";
      else if (/virtual/.test(title)) mode = "vnodes";
      else if (/replicate/.test(title)) mode = "replicate";
      else mode = ["modulo", "leave", "ring", "keys", "leave-keys", "join", "vnodes", "replicate"][clamp(idx, 0, 7)];
      const C = RING_C, TAU2 = TAU;
      const ids = ["n1", "n2", "n3", "n4", "n5", "n6"];
      const stepActive = (step.ringActive || []).slice();
      const leaveId = step.ringLeave || ((mode === "leave" || mode === "leave-keys") ? "n2" : null);
      const joinId = step.ringJoin || ((mode === "join" || mode === "vnodes" || mode === "replicate") ? "n4" : null);
      const ownerSet = [];
      const idle = {}, badgeMap = {};
      let activeList = stepActive.length ? stepActive.slice() : ["n1", "n2", "n3", "n4"];

      ctx.nodes = (scene.nodes || []).map(function (n) { return Object.assign({}, n); });
      ctx.edges = [];
      ctx.activeNodes = ctx.activeNodes || {};
      ctx.haloTone = ctx.haloTone || {};

      if (mode === "modulo" || mode === "leave") {
        const list = mode === "leave" ? ["n1", "n3", "n4"] : ["n1", "n2", "n3", "n4"];
        activeList = list.slice();
        list.forEach(function (id) { ownerSet.push(id); });
        idle.n5 = true; idle.n6 = true;
        if (mode === "leave") { ctx.states.n2 = "down"; badgeMap.n2 = { text: "left", tone: "red" }; }
      } else {
        activeList.forEach(function (id) { ownerSet.push(id); });
        idle.n5 = true; idle.n6 = true;
        if (mode === "leave-keys") { ctx.states.n2 = "down"; badgeMap.n2 = { text: "leaving", tone: "rose" }; }
        if (mode === "join") { ctx.states[joinId] = "new"; badgeMap[joinId] = { text: "joining", tone: "green" }; }
        if (mode === "vnodes" || mode === "replicate") {
          ctx.states[joinId] = "new"; badgeMap[joinId] = { text: "joined", tone: "green" };
        }
      }
      ctx.idle = idle;
      activeList.forEach(function (id) {
        ctx.activeNodes[id] = true;
        if (!ctx.haloTone[id]) ctx.haloTone[id] = "orange";
      });

      ids.forEach(function (id) {
        const num = +id.slice(1);
        if (mode === "modulo" || mode === "leave") {
          if (id === "n5" || id === "n6") { ctx.labels[id] = { compact: true, hidden: true }; return; }
          if (mode === "leave" && id === "n2") { ctx.labels[id] = { title: "node 2", sub: "removed", compact: true }; return; }
          const bucket = mode === "leave" ? (ownerSet.indexOf(id) + 1) : num;
          ctx.labels[id] = { title: "node " + num, sub: "bucket " + bucket, compact: true };
        } else {
          ctx.labels[id] = { compact: true };
        }
      });
      ctx.labelBadges = badgeMap;

      const allSet = {};
      ids.forEach(function (id) { allSet[id] = true; });
      ctx.postEdges = function (c) {
        const fit = AppDiagram._fit, k = fit.k;
        const P = function (x, z) { return AppDiagram._project(x, z, 0); };
        const ringPt = function (a, r) { return P(C.x + Math.cos(a) * r, C.z + Math.sin(a) * r); };
        const nodeAngle = function (i) { return -Math.PI / 2 + i * Math.PI / 3; };
        const keyAngle = function (i) { return -Math.PI / 2 + (i + 0.5) * TAU2 / 12; };
        const colOf = function (id) {
          const idx2 = +String(id).slice(1) - 1;
          return (c.nodes[idx2] && c.nodes[idx2].color) || "#93c6ea";
        };
        const nextOwner = function (keyI, set, skip) {
          const start = Math.floor(keyI / 2) + 1;
          for (let s = 0; s < 6; s++) {
            const id = ids[(start + s) % 6];
            if (skip && id === skip) continue;
            if (set[id]) return id;
          }
          return null;
        };
        const dimRing = (mode === "modulo" || mode === "leave");
        const ringOp = dimRing ? 0.24 : 0.55;

        /* ring circle + ticks */
        const circ = groundArcPts(fit, C.x, C.z, C.r, 0, TAU2 - 0.001, 96);
        let ground = '<path d="' + pathFromPts(circ, true) + '" fill="none" stroke="#2a2d35" stroke-opacity="' + ringOp + '" stroke-width="2.2" stroke-dasharray="' + (dimRing ? "3 8" : "7 7") + '" stroke-linejoin="round"/>';
        const circ2 = groundArcPts(fit, C.x, C.z, C.r + 0.36, 0, TAU2 - 0.001, 96);
        ground += '<path d="' + pathFromPts(circ2, true) + '" fill="none" stroke="#2a2d35" stroke-opacity=".12" stroke-width="1.4"/>';
        let td = "";
        for (let i = 0; i < 48; i++) {
          const a = -Math.PI / 2 + i * TAU2 / 48;
          const p0 = ringPt(a, C.r - (i % 4 === 0 ? 0.2 : 0.11)), p1 = ringPt(a, C.r);
          td += "M" + p0.x.toFixed(1) + " " + p0.y.toFixed(1) + "L" + p1.x.toFixed(1) + " " + p1.y.toFixed(1);
        }
        ground += '<path d="' + td + '" fill="none" stroke="#2a2d35" stroke-opacity="' + (dimRing ? 0.16 : 0.5) + '" stroke-width="2" stroke-linecap="round"/>';
        c.ground += ground;

        /* key gems */
        const ownerOf = [], hotOf = [];
        for (let i = 0; i < 12; i++) {
          let owner, hot = false;
          if (mode === "modulo" || mode === "leave") {
            owner = ownerSet[i % ownerSet.length];
            if (mode === "leave") hot = ["n1", "n2", "n3", "n4"][i % 4] !== owner;
          } else if (mode === "leave-keys") {
            const base = nextOwner(i, allSet, null);
            owner = nextOwner(i, allSet, leaveId);
            hot = base === leaveId;
          } else if (mode === "join") {
            const before = nextOwner(i, allSet, joinId);
            owner = nextOwner(i, allSet, null);
            hot = before !== owner;
          } else {
            owner = nextOwner(i, allSet, null);
          }
          ownerOf.push(owner); hotOf.push(hot);
          const p = ringPt(keyAngle(i), C.r);
          const fill = hot ? "#ff9a4d" : shade(colOf(owner), 0.2);
          const pts = [
            { x: p.x, y: p.y - 0.15 * k }, { x: p.x + 0.2 * k, y: p.y },
            { x: p.x, y: p.y + 0.15 * k }, { x: p.x - 0.2 * k, y: p.y }
          ];
          const gem = '<g class="iso-gem' + (hot ? " is-hot" : "") + '"><path d="' + pathFromPts(pts, true) + '" fill="' + fill + '" stroke="#2a2d35" stroke-width="2" stroke-linejoin="round"/>' +
            '<circle cx="' + (p.x - 0.05 * k).toFixed(1) + '" cy="' + (p.y - 0.055 * k).toFixed(1) + '" r="' + (0.04 * k).toFixed(1) + '" fill="#ffffff" opacity=".85"/></g>';
          const wx = C.x + Math.cos(keyAngle(i)) * C.r, wz = C.z + Math.sin(keyAngle(i)) * C.r;
          c.extras.push({ depth: wx + wz, order: 300 + i, svg: gem });
        }

        /* key -> owner arcs on the plane */
        const keyArc = function (a0, a1, bow, color, width, flow, opacity) {
          let da = a1 - a0;
          while (da <= 0.04) da += TAU2;
          if (da > TAU2) da -= TAU2;
          const steps = Math.max(10, Math.round(da / 0.085));
          const pts = [];
          for (let i = 0; i <= steps; i++) {
            const t = i / steps, a = a0 + da * t;
            const rr = C.r - 0.84 * Math.pow(t, 3) - bow * Math.sin(Math.PI * t) - 0.10 * t;
            pts.push(ringPt(a, rr));
          }
          const n = pts.length;
          return '<g class="iso-arc"><path d="' + pathFromPts(pts, false) + '" fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="' + (opacity == null ? 1 : opacity) + '"' +
            (flow ? ' pathLength="100" class="iso-flow-col"' : "") + "/>" + arrowAt(pts[n - 1], pts[n - 3], 8.5, color, "#2a2d35", 1.4) + "</g>";
        };
        let over = "";
        if (mode === "modulo" || mode === "leave" || mode === "ring" || mode === "keys" || mode === "leave-keys" || mode === "join") {
          for (let i = 0; i < 12; i++) {
            const owner = ownerOf[i];
            const oi = +String(owner).slice(1) - 1;
            const hot = hotOf[i];
            let strong = hot;
            if (mode === "keys") strong = (i % 3 === 1);
            if (mode === "ring") strong = (i % 4 === 0);
            const bow = (mode === "ring" || mode === "keys") ? 0.18 : 0.36;
            const col = strong ? (mode === "leave" || mode === "leave-keys" || mode === "join" ? "#ff8a3d" : shade(colOf(owner), -0.05)) : shade(colOf(owner), -0.02);
            over += keyArc(keyAngle(i), nodeAngle(oi) - 0.11, bow, col, strong ? 3.0 : 2.1, strong, strong ? 0.95 : 0.42);
          }
        }
        if (mode === "replicate") {
          [0, 6].forEach(function (ki) {
            for (let h = 2; h >= 0; h--) {
              const ti = (Math.floor(ki / 2) + 1 + h) % 6;
              const col = shade(colOf(ids[ti]), -0.04);
              over += keyArc(keyAngle(ki), nodeAngle(ti) - 0.12, 0.2 + h * 0.2, col, 3.0 - h * 0.35, h === 0, 1 - h * 0.12);
            }
          });
          for (let h = 0; h < 3; h++) {
            const midA = nodeAngle((Math.floor(0 / 2) + 1 + h) % 6) - 0.52 - h * 0.14;
            const p = ringPt(midA, C.r + 0.62 + h * 0.22);
            c.chips.push({ text: "R" + (h + 1), tone: h === 0 ? "green" : h === 1 ? "yellow" : "orange", mini: true, bx: p.x, by: p.y, mode: "center" });
          }
        }
        if (mode === "vnodes") {
          for (let i = 0; i < 6; i++) {
            const na = nodeAngle(i), np = ringPt(na, C.r);
            const col = shade(colOf(ids[i]), 0.08);
            for (let j = 0; j < 3; j++) {
              const va = na + (j - 1) * 0.30;
              const vp = ringPt(va, C.r + 0.48);
              c.ground += '<path d="M' + np.x.toFixed(1) + " " + np.y.toFixed(1) + "L" + vp.x.toFixed(1) + " " + vp.y.toFixed(1) + '" stroke="#2a2d35" stroke-opacity=".3" stroke-width="1.6" stroke-dasharray="2 4" fill="none"/>' +
                '<circle class="iso-vnode" cx="' + vp.x.toFixed(1) + '" cy="' + vp.y.toFixed(1) + '" r="' + (0.115 * k).toFixed(1) + '" fill="' + col + '" stroke="#2a2d35" stroke-width="2.2"/>';
            }
          }
        }
        c.over += over;

        /* centre chip with the step's label */
        const cp = P(C.x, C.z);
        c.chips.push({
          text: step.label || "consistent hash ring", tone: "ink", big: true,
          bx: cp.x, by: cp.y - 0.02 * k, mode: "center"
        });
      };
    },

    /* ============================================================
       CAP theorem — two replicas, a partition barrier, two clients
       ============================================================ */
    _setupCap: function (ctx) {
      const scene = this._scene || {}, step = this._step || {};
      const CFG = {
        normal: {
          link: true, barrier: false, a: "ok", b: null,
          chipA: { text: "x = 1", tone: "green" }, chipB: { text: "x = 1", tone: "green" },
          callout: "Replicas stay in sync · one shared history",
          routes: [["clientA-a", 1], ["clientB-b", 1], ["a-b", 1], ["a-b", -1]]
        },
        partition: {
          link: false, barrier: true, a: null, b: null,
          callout: "Network partition · replicas can no longer confirm each other",
          routes: [["clientA-a", 1], ["clientB-b", 1]]
        },
        cp: {
          link: false, barrier: true, a: "ok", b: "down",
          chipA: { text: "x = 2 · committed", tone: "green" },
          chipB: { text: "writes refused", tone: "rose" },
          callout: "Choose consistency · the minority side refuses writes",
          routes: [["clientA-a", 1], ["clientA-a", -1]], blocked: "clientB-b"
        },
        ap: {
          link: false, barrier: true, a: "ok", b: "ok",
          chipA: { text: "x = 2", tone: "green" }, chipB: { text: "x = 1", tone: "orange" },
          callout: "Choose availability · both sides accept writes",
          routes: [["clientA-a", 1], ["clientA-a", -1], ["clientB-b", 1], ["clientB-b", -1]]
        },
        diverge: {
          link: false, barrier: true, a: "ok", b: "ok",
          chipA: { text: "x = 2", tone: "green" }, chipB: { text: "x = 1 · conflict", tone: "rose" },
          callout: "Divergent histories · the same record holds two values",
          routes: [["clientA-a", 1], ["clientA-a", -1], ["clientB-b", 1], ["clientB-b", -1]]
        },
        heal: {
          link: true, barrier: false, a: "ok", b: "ok",
          chipA: { text: "x = 2 · winner", tone: "green" }, chipB: { text: "x = 2 · reconciled", tone: "green" },
          callout: "Partition heals · exchange versions and reconcile",
          routes: [["clientA-a", 1], ["clientA-a", -1], ["clientB-b", 1], ["clientB-b", -1], ["a-b", 1], ["a-b", -1]]
        },
        mixed: {
          link: false, barrier: true, a: "ok", b: null,
          chipA: { text: "payments · consistent", tone: "green" }, chipB: { text: "reads · stale", tone: "yellow" },
          callout: "Choose per operation · payments vs reads",
          routes: [["clientA-a", 1], ["clientA-a", -1], ["clientB-b", -1]]
        }
      };
      const mode = (step.capMode && CFG[step.capMode]) ? step.capMode : "normal";
      const cfg = CFG[mode];
      ctx.nodes = (scene.nodes || []).map(function (n) { return Object.assign({}, n); });
      ctx.nodes.push({ id: "clientA", figure: "reader", shirt: "mOrange", label: "client A", sub: "read / write", x: -5.0, z: -2.0, scale: 0.68 });
      ctx.nodes.push({ id: "clientB", figure: "reader", shirt: "mBlue", label: "client B", sub: "read / write", x: 5.0, z: -2.0, scale: 0.68 });
      ctx.edges = [
        { id: "a-b", from: "a", to: "b", bend: 0, lift: 0.34 },
        { id: "clientA-a", from: "clientA", to: "a", bend: -0.1, lift: 0.28 },
        { id: "clientB-b", from: "clientB", to: "b", bend: 0.1, lift: 0.28 }
      ];
      if (cfg.a) ctx.states.a = cfg.a;
      if (cfg.b) ctx.states.b = cfg.b;
      if (mode === "cp") ctx.labelBadges.b = { text: "unavailable", tone: "red" };
      ctx.callout = cfg.callout;
      ctx.routes = (cfg.routes || []).map(function (p) { return { edgeId: p[0], dir: p[1] }; });

      ctx.postEdges = function (c) {
        const k = AppDiagram._fit.k;
        const em = {};
        c.edges.forEach(function (e) { em[e.id] = e; });
        const pm = AppDiagram._project(0, 0.15, 0);
        let extra = "";
        if (!cfg.link) {
          em["a-b"].hidden = true;
          const pts = em["a-b"].pts;
          if (pts && pts.length > 8) {
            const cut = Math.floor(pts.length * 0.38);
            const left = pts.slice(0, cut + 1), right = pts.slice(pts.length - 1 - cut);
            extra += '<g class="iso-edge-broken">' +
              '<path d="' + pathFromPts(left, false) + '" fill="none" stroke="#5a6577" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="2 8"/>' +
              '<path d="' + pathFromPts(right, false) + '" fill="none" stroke="#5a6577" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="2 8"/></g>';
          }
          const bh = Math.max(62, 1.42 * k);
          extra += barrierMarkup(pm.x, pm.y - bh * 0.32, bh);
          c.chips.push({ text: "partition", tone: "rose", mini: true, bx: pm.x, by: pm.y - bh * 0.32 - bh / 2 - 10, mode: "bottom" });
          c.ground += '<path d="M' + (pm.x - 1.6 * k).toFixed(1) + " " + (pm.y + 0.22 * k).toFixed(1) + " L" + (pm.x + 1.5 * k).toFixed(1) + " " + (pm.y + 0.30 * k).toFixed(1) + '" stroke="#e05252" stroke-opacity=".28" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round" fill="none"/>';
        } else {
          c.chips.push({ text: "link up", tone: "green", mini: true, bx: pm.x, by: pm.y - 0.6 * k, mode: "bottom" });
        }
        c.extraEdgesSvg = extra;
        const a = c.nodes[0], b = c.nodes[1];
        /* icon tops are known analytically here (node markup is generated after this hook) */
        const topOf = function (n) { return n.sy - 1.45 * k * n.scale; };
        if (cfg.chipA) c.chips.push({ text: cfg.chipA.text, tone: cfg.chipA.tone, bx: a.sx, by: topOf(a), mode: "bottom" });
        if (cfg.chipB) c.chips.push({ text: cfg.chipB.text, tone: cfg.chipB.tone, bx: b.sx, by: topOf(b), mode: "bottom" });
        if (cfg.blocked) {
          const be = em[cfg.blocked];
          if (be && be.pts) {
            const m = pointOnPoly(be.pts, 0.52);
            c.chips.push({ text: "blocked", tone: "rose", mini: true, bx: m.x, by: m.y - 16, mode: "center" });
          }
        }
      };
    },

    /* ============================================================
       Consensus — leader, followers, client and a replicated log tray
       ============================================================ */
    _setupConsensus: function (ctx) {
      const scene = this._scene || {}, step = this._step || {};
      const E = ["", "empty"];
      const CFG = {
        cluster: { leader: "n1", term: 7, states: { n1: "leader" }, log: [["x=1", "committed"], E, E, E], routes: [], callout: "Three nodes, one replicated log" },
        propose: { leader: "n1", term: 7, states: { n1: "leader" }, log: [["x=1", "committed"], ["y=2", "pending"], E, E], routes: [["client-n1", 1]], callout: "The leader appends entry 2 to its own log" },
        replicate: { leader: "n1", term: 7, states: { n1: "leader" }, log: [["x=1", "committed"], ["y=2", "pending"], E, E], routes: [["n1-n2", 1], ["n1-n3", 1]], callout: "The leader replicates entry 2 to both followers" },
        commit: { leader: "n1", term: 7, states: { n1: "leader", n3: "ok" }, log: [["x=1", "committed"], ["y=2", "committed"], E, E], routes: [["n1-n2", -1], ["n1-n3", -1]], callout: "A majority (2 of 3) acknowledged, so entry 2 is committed" },
        leaderdown: { leader: null, term: 7, states: { n1: "down" }, log: [["x=1", "committed"], ["y=2", "committed"], E, E], routes: [], callout: "Leader crashed · no new commits without a majority" },
        election: { leader: null, term: 7, states: { n1: "down", n2: "new" }, log: [["x=1", "committed"], ["y=2", "committed"], E, E], routes: [["n2-n3", 1], ["n2-n3", -1]], callout: "Election timeout · follower 1 requests votes for the next term" },
        newleader: { leader: "n2", term: 8, states: { n1: "down", n2: "leader", n3: "ok" }, log: [["x=1", "committed"], ["y=2", "committed"], E, E], routes: [["n2-n3", -1]], callout: "Follower 1 wins a majority and leads term 8" },
        newcommit: { leader: "n2", term: 8, states: { n1: "down", n2: "leader" }, log: [["x=1", "committed"], ["y=2", "committed"], ["z=3", "committed"], E], routes: [["n2-n3", 1], ["n2-n3", -1]], callout: "The new leader replicates and commits entry 3 with a majority" },
        rejoin: { leader: "n2", term: 8, states: { n1: "ok", n2: "leader" }, log: [["x=1", "committed"], ["y=2", "committed"], ["z=3", "committed"], E], routes: [["n1-n2", -1], ["n1-n2", 1]], callout: "The old leader learns term 8, discards stale entries and catches up" }
      };
      const key = (step.consensusState && CFG[step.consensusState]) ? step.consensusState : "cluster";
      const cfg = CFG[key];
      ctx.nodes = (scene.nodes || []).map(function (n) { return Object.assign({}, n); });
      ctx.nodes.push({ id: "client", figure: "developer", shirt: "mOrange", label: "client", sub: "proposes writes", x: 0, z: 2.78, scale: 0.66 });
      ctx.edges = (scene.edges || []).map(function (e) { return Object.assign({}, e); });
      ctx.edges.push({ id: "client-n1", from: "client", to: "n1", bend: 0.62, lift: 0.3 });
      Object.keys(cfg.states).forEach(function (id) { ctx.states[id] = cfg.states[id]; });
      ctx.callout = cfg.callout;
      ctx.routes = (cfg.routes || []).map(function (p) { return { edgeId: p[0], dir: p[1] }; });
      const st = cfg.states, term = cfg.term;
      ctx.labels.n1 = {
        title: "node A",
        sub: st.n1 === "down" ? "crashed · stale term 7" : st.n1 === "leader" ? "leader · term " + term : "catching up · term " + term
      };
      ctx.labels.n2 = {
        title: "node B",
        sub: st.n2 === "leader" ? "leader · term " + term : st.n2 === "new" ? "candidate · requests votes" : "follower"
      };
      ctx.labels.n3 = { title: "node C", sub: st.n2 === "leader" ? "follower 2" : "follower 3" };
      if (key === "rejoin") ctx.labelBadges.n1 = { text: "rejoined", tone: "green" };
      ctx.labels.client = { title: "client", sub: key === "propose" || key === "replicate" ? "proposing a write" : "proposes writes" };

      ctx.postEdges = function (c) {
        const fit = AppDiagram._fit, k = fit.k;
        const P = function (x, z) { return AppDiagram._project(x, z, 0); };
        /* log tray on the plane */
        const q = [P(-1.52, -0.12), P(1.52, -0.12), P(1.52, 0.74), P(-1.52, 0.74)];
        const sh = q.map(function (p) { return { x: p.x + 4, y: p.y + 5 }; });
        c.ground += '<path d="' + pathFromPts(sh, true) + '" fill="#2a2d35" opacity=".09"/>' +
          '<path d="' + pathFromPts(q, true) + '" fill="#fffdf8" fill-opacity=".8" stroke="#2a2d35" stroke-opacity=".5" stroke-width="2" stroke-dasharray="7 6" stroke-linejoin="round"/>';
        /* four log tablets (upright cards) sitting on the tray */
        const tones = { committed: "#a9e8b8", pending: "#ffe08a", "new": "#ffc08a", empty: "#fffdf8" };
        for (let i = 0; i < 4; i++) {
          const ent = cfg.log[i] || E;
          const tz = 0.30, tx = -1.11 + i * 0.74;
          const p = P(tx, tz);
          const w = 0.58 * k, h = 0.66 * k, x = p.x - w / 2, y = p.y - h - 0.10 * k;
          const stt = ent[1], txt = ent[0];
          const empty = stt === "empty";
          const fill = tones[stt] || "#fffdf8";
          const fs = function (v) { return (v * k).toFixed(1); };
          let m = '<g class="iso-tablet iso-' + stt + '">';
          m += '<rect x="' + (x + 3.5).toFixed(1) + '" y="' + (y + 4.5).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + fs(0.13) + '" fill="#2a2d35" opacity=".13"/>';
          m += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + fs(0.13) + '" fill="' + fill + '" stroke="#2a2d35" stroke-width="2.2"' + (empty ? ' stroke-dasharray="5 5" stroke-opacity=".5"' : "") + "/>";
          m += '<text x="' + (x + 0.09 * k).toFixed(1) + '" y="' + (y + 0.18 * k).toFixed(1) + '" font-family="IBM Plex Mono, Consolas, monospace" font-size="' + fs(0.135) + '" font-weight="700" fill="#2a2d35" fill-opacity=".62">' + (i + 1) + "</text>";
          if (!empty) {
            m += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (y + h * 0.69).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, Consolas, monospace" font-size="' + fs(0.205) + '" font-weight="700" fill="#1f2430">' + esc(txt) + "</text>";
          } else {
            m += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (y + h * 0.68).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, Consolas, monospace" font-size="' + fs(0.2) + '" font-weight="600" fill="#2a2d35" fill-opacity=".35">· · ·</text>';
          }
          if (stt === "committed") m += '<circle cx="' + (x + w - 0.105 * k).toFixed(1) + '" cy="' + (y + 0.115 * k).toFixed(1) + '" r="' + fs(0.06) + '" fill="#2fbf71" stroke="#2a2d35" stroke-width="1.6"/>';
          m += "</g>";
          c.extras.push({ depth: tx + tz + 0.02, order: 400 + i, svg: m });
        }
        const cp = P(0.25, 1.10);
        c.chips.push({ text: "replicated log · term " + cfg.term, tone: "ink", mini: true, bx: cp.x, by: cp.y + 4, mode: "top" });
      };
    },
  };

  const HERO_LOOP = 8.4;
  const HERO_PHASES = [
    { from: 0, to: 1.7, foot: 0, edges: ["you-dns"], nodes: ["you", "dns"] },
    { from: 1.7, to: 3.6, foot: 1, edges: ["you-server"], nodes: ["you", "server"] },
    { from: 3.6, to: 6.3, foot: 2, edges: ["you-server", "server-db"], nodes: ["you", "server", "db"] },
    { from: 6.3, to: 8.4, foot: 3, edges: ["you-server"], nodes: ["you", "server"] }
  ];

  function barrierMarkup(cx, cy, h) {
    const top = cy - h / 2, bot = cy + h / 2, hw = 15;
    const zig = [[0, 0], [-6, 0.18], [6, 0.36], [-5, 0.55], [5, 0.74], [0, 1]];
    const z = zig.map(function (p) { return [cx + p[0], top + p[1] * h]; });
    let l = "M" + (cx - hw + 2) + " " + top + " L" + (cx - hw - 4) + " " + bot;
    let r = "M" + (cx + hw - 2) + " " + top + " L" + (cx + hw + 4) + " " + bot;
    for (let i = z.length - 1; i >= 0; i--) { l += " L" + z[i][0] + " " + z[i][1]; r += " L" + z[i][0] + " " + z[i][1]; }
    l += " Z"; r += " Z";
    return '<g class="iso-barrier">' +
      '<path d="M' + (cx - hw - 14) + " " + (top + 12) + " l-9 9 l10 5 z" + '" fill="#ffb3a3" stroke="#2a2d35" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M' + (cx + hw + 10) + " " + (bot - 28) + " l9 -8 l-2 12 z" + '" fill="#ffb3a3" stroke="#2a2d35" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="' + l + '" fill="#ff8f7e" stroke="#2a2d35" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="' + r + '" fill="#ffc4b4" stroke="#2a2d35" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M' + (cx - hw + 6) + " " + (top + h * 0.2) + " L" + (cx - hw + 3) + " " + (top + h * 0.42) + '" stroke="#ffffff" stroke-opacity=".75" stroke-width="2.2" stroke-linecap="round" fill="none"/>' +
      "</g>";
  }

  function packetSvg(color) {
    return '<circle r="11" fill="' + color + '" opacity=".2"/><circle r="5.4" fill="' + color + '" stroke="#2a2d35" stroke-width="1.8"/><circle cx="-1.6" cy="-1.7" r="1.4" fill="#ffffff" opacity=".9"/>';
  }

  function gridMarkup(fit) {
    const R = 52, FAR = 80, k = fit.k;
    let d1 = "", d2 = "";
    for (let n = -R; n <= R; n++) {
      const ax = fit.cx + (n - (-FAR)) * k, ay = fit.cy + (n + (-FAR)) * k * ISO_Y;
      const bx = fit.cx + (n - FAR) * k, by = fit.cy + (n + FAR) * k * ISO_Y;
      const cx1 = fit.cx + ((-FAR) - n) * k, cy1 = fit.cy + ((-FAR) + n) * k * ISO_Y;
      const dx1 = fit.cx + (FAR - n) * k, dy1 = fit.cy + (FAR + n) * k * ISO_Y;
      const seg = "M" + ax.toFixed(1) + " " + ay.toFixed(1) + "L" + bx.toFixed(1) + " " + by.toFixed(1) +
        "M" + cx1.toFixed(1) + " " + cy1.toFixed(1) + "L" + dx1.toFixed(1) + " " + dy1.toFixed(1);
      if (n % 4 === 0) d2 += seg; else d1 += seg;
    }
    return '<g class="iso-grid" pointer-events="none"><path d="' + d1 + '" fill="none" stroke="#2a2d35" stroke-opacity=".065" stroke-width="1"/><path d="' + d2 + '" fill="none" stroke="#2a2d35" stroke-opacity=".075" stroke-width="1.2"/></g>';
  }

  function bgMarkup(scene, W, H) {
    const tint = (scene && scene.tint) || "#e8eef2";
    const paper = mixHex("#f7f9f2", tint, 0.5);
    const c0 = shade(paper, 0.26), c1 = shade(paper, -0.03);
    const h = hashStr((scene && scene.id) || "scene");
    const blobs = ["#ffd9b8", "#cfe6fb", "#e6d9fb", "#cdeedd", "#ffe6a8", "#ffd6d9"];
    const b1 = blobs[h % blobs.length], b2 = blobs[(h + 2) % blobs.length];
    return '<defs><radialGradient id="isoPaper" cx="50%" cy="40%" r="78%"><stop offset="0" stop-color="' + c0 + '"/><stop offset="1" stop-color="' + c1 + '"/></radialGradient></defs>' +
      '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#isoPaper)"/>' +
      '<circle cx="' + (W * 0.94).toFixed(0) + '" cy="' + (H * 0.05).toFixed(0) + '" r="' + (Math.min(W, H) * 0.34).toFixed(0) + '" fill="' + shade(b1, 0.22) + '" opacity=".4"/>' +
      '<circle cx="' + (W * 0.03).toFixed(0) + '" cy="' + (H * 0.99).toFixed(0) + '" r="' + (Math.min(W, H) * 0.3).toFixed(0) + '" fill="' + shade(b2, 0.2) + '" opacity=".34"/>';
  }

  window.AppDiagram = AppDiagram;
})();
