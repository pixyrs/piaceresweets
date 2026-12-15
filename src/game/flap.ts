/**
 * Piacere Flap: a donut flies through chocolate sticks to reach the box.
 * Everything is drawn with canvas shapes, except the logo on the finish box.
 * The world uses a fixed height of 640 units; width follows the screen.
 */

export type Phase = "ready" | "playing" | "over" | "won";
export type Result = { score: number; kcal: number; progress: number; won: boolean };

import logoUrl from "@/assets/logo-white.webp";

const logo = typeof Image !== "undefined" ? new Image() : null;
if (logo) logo.src = logoUrl;

type Stick = { x: number; gapY: number; gap: number; move: number; seed: number; passed: boolean };
type Bit = { x: number; y: number; vx: number; vy: number; life: number; color: string; r: number };

const H = 640;
const FLOOR = H - 64;
const R = 21; // donut radius
const TOTAL = 100; // sticks to the finish (10 levels)
const STICK_W = 66;
const GRAVITY = 1750;
const FLAP = -540;

const SPRINKLES = ["#ffffff", "#ffd45c", "#7fd3f7", "#b5e48c", "#c2185b"];

const rand = (s: number) => {
  const x = Math.sin(s * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export class FlapGame {
  private ctx: CanvasRenderingContext2D;
  private W = 400;
  private scale = 1;
  private dpr = 1;
  private raf = 0;
  private last = 0;

  phase: Phase = "ready";
  private y = H * 0.45;
  private vy = 0;
  private rot = 0;
  private squash = 0;
  private t = 0;
  private dist = 0;
  private sticks: Stick[] = [];
  private spawned = 0;
  private score = 0;
  private flaps = 0;
  private finishX = Infinity;
  private bits: Bit[] = [];
  private toast = { text: "", life: 0 };
  private deadTimer = 0;
  private bg: { x: number; y: number; r: number; c: string; d: number }[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    private hooks: {
      onPhase: (p: Phase, r?: Result) => void;
      text: { score: string; level: string; faster: string; tap: string };
    },
  ) {
    this.ctx = canvas.getContext("2d")!;
    for (let i = 0; i < 46; i++) {
      this.bg.push({
        x: rand(i) * 2000,
        y: rand(i + 50) * FLOOR,
        r: 2 + rand(i + 99) * 3,
        c: SPRINKLES[i % SPRINKLES.length],
        d: 0.15 + rand(i + 7) * 0.35,
      });
    }
    this.resize();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    this.scale = (r.height * this.dpr) / H;
    this.W = (r.width * this.dpr) / this.scale;
  }

  /* ------------------------------------------------------------ */
  /* input / state                                                */
  /* ------------------------------------------------------------ */

  reset() {
    this.y = H * 0.45;
    this.vy = 0;
    this.rot = 0;
    this.dist = 0;
    this.sticks = [];
    this.spawned = 0;
    this.score = 0;
    this.flaps = 0;
    this.finishX = Infinity;
    this.bits = [];
    this.deadTimer = 0;
    this.toast.life = 0;
    this.setPhase("ready");
  }

  flap() {
    if (this.phase === "ready") this.setPhase("playing");
    if (this.phase !== "playing") return;
    this.vy = FLAP;
    this.squash = 1;
    this.flaps++;
    for (let i = 0; i < 4; i++) this.burst(this.px - R * 0.6, this.y + R * 0.4, "#ffffff", 1, 90);
  }

  private setPhase(p: Phase) {
    this.phase = p;
    if (p === "over" || p === "won") {
      this.hooks.onPhase(p, {
        score: this.score,
        kcal: Math.round(this.flaps * 0.6 + this.score * 2) / 10,
        progress: Math.min(1, this.score / TOTAL),
        won: p === "won",
      });
    } else this.hooks.onPhase(p);
  }

  private get px() {
    return Math.min(this.W * 0.3, 260);
  }

  /* difficulty 0 → 1 as you approach the finish */
  private get level() {
    return Math.min(9, Math.floor(this.score / 10));
  }
  private diff(n = this.spawned) {
    return Math.min(1, n / TOTAL);
  }
  private speed() {
    return 175 + 175 * this.diff(this.score);
  }

  /* ------------------------------------------------------------ */
  /* simulation                                                   */
  /* ------------------------------------------------------------ */

  private spawn(x: number) {
    const d = this.diff();
    const gap = 215 - 85 * d;
    const amp = 120 + 80 * d;
    const prev = this.sticks.length ? this.sticks[this.sticks.length - 1].gapY : FLOOR / 2;
    // keep consecutive gaps reachable
    const target = FLOOR / 2 + (rand(this.spawned * 3.7 + 1) - 0.5) * 2 * amp;
    const maxJump = 150 - 15 * d;
    const gapY = Math.max(gap / 2 + 40, Math.min(FLOOR - gap / 2 - 30, prev + Math.max(-maxJump, Math.min(maxJump, target - prev))));
    const move = this.spawned >= 30 && rand(this.spawned + 9) > 0.75 - 0.4 * d ? 16 + 28 * d : 0;
    this.sticks.push({ x, gapY, gap, move, seed: this.spawned, passed: false });
    this.spawned++;
  }

  private gapAt(s: Stick) {
    return s.gapY + (s.move ? Math.sin(this.t * 1.6 + s.seed) * s.move : 0);
  }

  private burst(x: number, y: number, color: string, n: number, sp = 260) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = sp * (0.4 + Math.random() * 0.8);
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.6 + Math.random() * 0.5, color, r: 2 + Math.random() * 3 });
    }
  }

  private crash() {
    if (this.phase !== "playing") return;
    this.burst(this.px, this.y, "#e3a868", 14);
    this.burst(this.px, this.y, "#f27aa3", 10);
    for (let i = 0; i < 8; i++) this.burst(this.px, this.y, SPRINKLES[i % SPRINKLES.length], 1);
    navigator.vibrate?.(60);
    this.vy = -260;
    this.phase = "over"; // fall first, then report
    this.deadTimer = 0.75;
  }

  private update(dt: number) {
    this.t += dt;
    this.squash = Math.max(0, this.squash - dt * 6);
    if (this.toast.life > 0) this.toast.life -= dt;

    this.bits = this.bits.filter((b) => (b.life -= dt) > 0);
    for (const b of this.bits) {
      b.vy += 900 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }

    if (this.phase === "ready") {
      this.y = H * 0.45 + Math.sin(this.t * 3) * 10;
      this.rot = Math.sin(this.t * 3) * 0.08;
      this.dist += 60 * dt;
      return;
    }

    if (this.phase === "won") {
      this.y += (H * 0.42 - this.y) * Math.min(1, dt * 3);
      this.rot += dt * 4;
      return;
    }

    // physics (also while falling after a crash)
    this.vy = Math.min(900, this.vy + GRAVITY * dt);
    this.y += this.vy * dt;
    this.rot = Math.max(-0.45, Math.min(1.2, this.vy / 650));
    if (this.y < R) {
      this.y = R;
      this.vy = 0;
    }
    if (this.y > FLOOR - R) {
      this.y = FLOOR - R;
      if (this.phase === "playing") this.crash();
      this.vy = 0;
    }

    if (this.phase === "over") {
      this.deadTimer -= dt;
      if (this.deadTimer <= 0 && this.deadTimer > -1) {
        this.deadTimer = -2;
        this.setPhase("over");
      }
      return;
    }

    // world scroll
    const v = this.speed();
    this.dist += v * dt;
    for (const s of this.sticks) s.x -= v * dt;
    this.finishX -= v * dt;
    this.sticks = this.sticks.filter((s) => s.x > -STICK_W - 20);

    // spawn ahead
    const spacing = 300 - 80 * this.diff();
    if (this.spawned === 0) this.spawn(Math.min(this.W + 40, this.px + 460));
    const lastX = this.sticks.length ? this.sticks[this.sticks.length - 1].x : -Infinity;
    if (this.spawned < TOTAL && this.sticks.length && lastX < this.W + 40) this.spawn(lastX + spacing);
    if (this.spawned === TOTAL && this.finishX === Infinity && this.sticks.length) {
      this.finishX = this.sticks[this.sticks.length - 1].x + spacing + 40;
    }

    // collisions + scoring
    const px = this.px;
    for (const s of this.sticks) {
      const gy = this.gapAt(s);
      const top = gy - s.gap / 2;
      const bot = gy + s.gap / 2;
      if (px + R * 0.82 > s.x && px - R * 0.82 < s.x + STICK_W) {
        if (this.y - R * 0.82 < top || this.y + R * 0.82 > bot) this.crash();
      }
      if (!s.passed && s.x + STICK_W < px - R) {
        s.passed = true;
        this.score++;
        this.burst(px, this.y, SPRINKLES[this.score % SPRINKLES.length], 5, 160);
        if (this.score % 10 === 0 && this.score < TOTAL) {
          this.toast = { text: `${this.hooks.text.level} ${this.level + 1} · ${this.hooks.text.faster}`, life: 1.6 };
        }
      }
    }

    if (this.finishX < px) {
      for (let i = 0; i < 30; i++) this.burst(px, this.y, SPRINKLES[i % SPRINKLES.length], 1, 380);
      this.setPhase("won");
    }
  }

  /* ------------------------------------------------------------ */
  /* drawing                                                      */
  /* ------------------------------------------------------------ */

  private loop(now: number) {
    const dt = this.last ? Math.min(1 / 30, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    if (!document.hidden) {
      this.update(dt);
      this.draw();
    }
    this.raf = requestAnimationFrame(this.loop);
  }

  private draw() {
    const c = this.ctx;
    const W = this.W;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);

    // sky
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#fde6ee");
    g.addColorStop(1, "#f6b9cd");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // drifting sprinkles (parallax)
    for (const b of this.bg) {
      const x = (((b.x - this.dist * b.d) % (W + 40)) + W + 40) % (W + 40) - 20;
      c.globalAlpha = 0.35;
      c.fillStyle = b.c;
      c.save();
      c.translate(x, b.y);
      c.rotate(b.x);
      c.beginPath();
      c.roundRect(-b.r * 1.8, -b.r / 2, b.r * 3.6, b.r, b.r / 2);
      c.fill();
      c.restore();
    }
    c.globalAlpha = 1;

    for (const s of this.sticks) this.drawStick(s);
    if (this.finishX < W + 200) this.drawBox(this.finishX);
    this.drawFloor();

    for (const b of this.bits) {
      c.globalAlpha = Math.min(1, b.life * 2);
      c.fillStyle = b.color;
      c.beginPath();
      c.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    this.drawDonut(this.px, this.y, this.rot);
    this.drawHud();
  }

  private drawStick(s: Stick) {
    const c = this.ctx;
    const gy = this.gapAt(s);
    const top = gy - s.gap / 2;
    const bot = gy + s.gap / 2;
    const x = s.x;
    const w = STICK_W;

    const body = (y0: number, y1: number, capAtBottom: boolean) => {
      const gr = c.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, "#2e190f");
      gr.addColorStop(0.35, "#6b3d27");
      gr.addColorStop(0.6, "#4a2a1c");
      gr.addColorStop(1, "#24130c");
      c.fillStyle = gr;
      c.beginPath();
      c.roundRect(x, y0, w, y1 - y0, capAtBottom ? [0, 0, w / 2, w / 2] : [w / 2, w / 2, 0, 0]);
      c.fill();
      // drizzle
      c.save();
      c.beginPath();
      c.roundRect(x, y0, w, y1 - y0, capAtBottom ? [0, 0, w / 2, w / 2] : [w / 2, w / 2, 0, 0]);
      c.clip();
      c.strokeStyle = "rgba(160,105,70,.55)";
      c.lineWidth = 4;
      c.lineCap = "round";
      const start = Math.floor(y0 / 30) * 30;
      for (let y = start; y < y1; y += 30) {
        c.beginPath();
        c.moveTo(x - 4, y);
        c.quadraticCurveTo(x + w / 2, y + 14, x + w + 4, y - 6);
        c.stroke();
      }
      // walnut crumbs
      for (let i = 0; i < 10; i++) {
        const cy = y0 + rand(s.seed * 13 + i + (capAtBottom ? 0 : 50)) * (y1 - y0);
        const cx = x + 8 + rand(s.seed * 7 + i * 3) * (w - 16);
        c.fillStyle = i % 3 ? "#d9a35b" : "#f1d29b";
        c.beginPath();
        c.arc(cx, cy, 2.2 + rand(i + s.seed) * 1.6, 0, Math.PI * 2);
        c.fill();
      }
      // gloss
      c.fillStyle = "rgba(255,255,255,.13)";
      c.fillRect(x + w * 0.22, y0, 5, y1 - y0);
      c.restore();
    };

    body(-20, top, true);
    body(bot, FLOOR + 10, false);

    // chocolate drips from the top stick
    c.fillStyle = "#4a2a1c";
    for (let i = 0; i < 3; i++) {
      const dx = x + 12 + i * 20 + rand(s.seed + i) * 6;
      const len = 8 + rand(s.seed * 3 + i) * 14;
      c.beginPath();
      c.ellipse(dx, top - 4 + len / 2, 4.5, len / 2 + 2, 0, 0, Math.PI * 2);
      c.fill();
    }
  }

  private drawFloor() {
    const c = this.ctx;
    const W = this.W;
    c.fillStyle = "#ec5f8f";
    c.fillRect(0, FLOOR, W, H - FLOOR);
    c.fillStyle = "#f27aa3";
    const off = -(this.dist % 40);
    for (let x = off; x < W; x += 40) {
      c.beginPath();
      c.moveTo(x, FLOOR);
      c.lineTo(x + 20, FLOOR);
      c.lineTo(x + 4, H);
      c.lineTo(x - 16, H);
      c.fill();
    }
    c.fillStyle = "#c2185b";
    c.fillRect(0, FLOOR, W, 5);
  }

  private drawDonut(x: number, y: number, rot: number) {
    const c = this.ctx;
    const s = 1 + this.squash * 0.12;
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(s, 2 - s);
    // shadow
    c.fillStyle = "rgba(90,20,48,.18)";
    c.beginPath();
    c.ellipse(2, R * 0.9, R * 0.9, R * 0.28, 0, 0, Math.PI * 2);
    c.fill();
    // dough
    c.fillStyle = "#e3a868";
    c.beginPath();
    c.arc(0, 0, R, 0, Math.PI * 2);
    c.arc(0, 0, R * 0.34, 0, Math.PI * 2, true);
    c.fill("evenodd");
    // icing with wavy edge
    c.fillStyle = "#f27aa3";
    c.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rr = R * (0.82 + Math.sin(a * 5) * 0.06);
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.closePath();
    c.arc(0, 0, R * 0.42, 0, Math.PI * 2, true);
    c.fill("evenodd");
    // sprinkles
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3;
      const rr = R * (0.6 + (i % 2) * 0.1);
      c.save();
      c.translate(Math.cos(a) * rr, Math.sin(a) * rr);
      c.rotate(a * 2);
      c.fillStyle = SPRINKLES[i % SPRINKLES.length];
      c.beginPath();
      c.roundRect(-3, -1, 6, 2.2, 1);
      c.fill();
      c.restore();
    }
    // shine
    c.strokeStyle = "rgba(255,255,255,.55)";
    c.lineWidth = 2.5;
    c.lineCap = "round";
    c.beginPath();
    c.arc(0, 0, R * 0.68, Math.PI * 1.1, Math.PI * 1.45);
    c.stroke();
    c.restore();
  }

  private drawBox(x: number) {
    const c = this.ctx;
    const w = 150;
    const h = 120;
    const y = FLOOR - h;
    // glow
    const g = c.createRadialGradient(x + w / 2, y + h / 2, 10, x + w / 2, y + h / 2, 170);
    g.addColorStop(0, "rgba(255,255,255,.7)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(x - 120, y - 120, w + 240, h + 240);
    c.fillStyle = "#3a2219";
    c.beginPath();
    c.roundRect(x + 8, y - 14, w - 16, 26, 6);
    c.fill();
    c.fillStyle = "#5a3424";
    c.beginPath();
    c.roundRect(x, y, w, h, [4, 4, 14, 14]);
    c.fill();
    if (logo?.complete && logo.naturalWidth) {
      const lw = 128;
      const lh = (lw * logo.naturalHeight) / logo.naturalWidth;
      c.drawImage(logo, x + (w - lw) / 2, y + (h - lh) / 2 + 4, lw, lh);
    } else {
      c.fillStyle = "#fbeef2";
      c.font = "900 30px 'Inter Tight', system-ui, sans-serif";
      c.textAlign = "center";
      c.fillText("piacere", x + w / 2, y + h * 0.62);
    }
    // bow
    c.fillStyle = "#ec5f8f";
    c.beginPath();
    c.ellipse(x + w / 2 - 18, y - 16, 18, 10, -0.4, 0, Math.PI * 2);
    c.ellipse(x + w / 2 + 18, y - 16, 18, 10, 0.4, 0, Math.PI * 2);
    c.fill();
  }

  private drawHud() {
    const c = this.ctx;
    const W = this.W;
    c.textAlign = "center";

    if (this.phase !== "ready") {
      // progress to the box
      const narrow = W < 520;
      const top = narrow ? 78 : 28;
      const bw = Math.min(W * (narrow ? 0.72 : 0.5), 360);
      const bx = (W - bw) / 2 - 13;
      c.fillStyle = "rgba(90,20,48,.15)";
      c.beginPath();
      c.roundRect(bx, top, bw, 10, 5);
      c.fill();
      c.fillStyle = "#c2185b";
      c.beginPath();
      c.roundRect(bx, top, Math.max(10, bw * Math.min(1, this.score / TOTAL)), 10, 5);
      c.fill();
      c.fillStyle = "#5a3424";
      c.beginPath();
      c.roundRect(bx + bw + 6, top - 5, 20, 18, 3);
      c.fill();
      c.fillStyle = "#ec5f8f";
      c.fillRect(bx + bw + 14, top - 5, 4, 18);

      // score
      c.font = "900 54px 'Inter Tight', system-ui, sans-serif";
      c.lineWidth = 8;
      c.strokeStyle = "rgba(90,20,48,.35)";
      c.strokeText(String(this.score), W / 2, top + 72);
      c.fillStyle = "#ffffff";
      c.fillText(String(this.score), W / 2, top + 72);
    } else {
      c.font = "700 15px 'Inter', system-ui, sans-serif";
      c.fillStyle = "rgba(90,20,48,.75)";
      c.fillText(this.hooks.text.tap.toUpperCase(), this.px, this.y + R + 34);
    }

    if (this.toast.life > 0) {
      c.globalAlpha = Math.min(1, this.toast.life * 2);
      c.font = "900 26px 'Inter Tight', system-ui, sans-serif";
      c.fillStyle = "#c2185b";
      c.fillText(this.toast.text, W / 2, H * 0.3);
      c.globalAlpha = 1;
    }
  }
}
