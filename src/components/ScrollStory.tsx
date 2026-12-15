import {
  CSSProperties,
  MutableRefObject,
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
} from "react";
import { Bookmark, Heart, MessageCircle, Repeat2, Send } from "lucide-react";
import avatar from "@/assets/piacere-avatar.webp";
import logoPink from "@/assets/logo-pink.webp";
import logoWhite from "@/assets/logo-white.webp";
import { useLang } from "@/i18n/LanguageContext";
import { installScrollTicker, onTick, requestTick, scrollToY } from "@/lib/scrollTicker";
import cutDonuts from "@/assets/cutouts/donuts.webp";
import cutTruffle from "@/assets/cutouts/truffle-roll.webp";
import cutCrescents from "@/assets/cutouts/crescents.webp";
import cutPeaches from "@/assets/cutouts/peaches.webp";
import cutWalnuts from "@/assets/cutouts/walnuts.webp";
import cutBeans from "@/assets/cutouts/coffee-beans.webp";

/* ================================================================== */
/* data                                                                */
/* ================================================================== */

export type StorySweet = { id: string; img: string; name: string; desc: string; price: number };

const CUTOUT: Record<string, string> = {
  donuts: cutDonuts,
  "truffle-roll": cutTruffle,
  crescents: cutCrescents,
  peaches: cutPeaches,
  walnuts: cutWalnuts,
  "coffee-beans": cutBeans,
};

type Particle = "chunk" | "peach" | "ring" | "walnut" | "moon" | "bean";
type Flavour = {
  id: string;
  word: string;
  split?: [string, string];
  bg: string;
  ink: string;
  particle: Particle;
  dark?: boolean;
};

const FLAVOURS: Flavour[] = [
  { id: "truffle-roll", word: "Cacao", bg: "#efe5de", ink: "#4a2a1c", particle: "chunk" },
  { id: "peaches", word: "Pesca", bg: "#f9dccb", ink: "#d95a36", particle: "peach" },
  { id: "donuts", word: "Caramello", split: ["Cara", "mello"], bg: "#f5e1c4", ink: "#a8571c", particle: "ring" },
  { id: "walnuts", word: "Noce", bg: "#ece0cc", ink: "#74492a", particle: "walnut" },
  { id: "crescents", word: "Luna", bg: "#f2e9dc", ink: "#9a6a2c", particle: "moon" },
  { id: "coffee-beans", word: "Caffè", bg: "#2a1a13", ink: "#ecd9bf", particle: "bean", dark: true },
];

const CREAM = "#f4efe9";
const BOX_BG = "#e9efe6";

/* timeline, in "screens" of scroll */
const TAG_END = 1.4;
const F0 = 3.1; // first flavour starts
const FL = 1.6; // length of one flavour chapter
const BOX_START = F0 + FLAVOURS.length * FL;
const BOX_LEN = 2.3;
const STORY_LEN = BOX_START + BOX_LEN;
const fStart = (k: number) => F0 + k * FL;

/* ================================================================== */
/* math                                                                */
/* ================================================================== */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeIn = (t: number) => t * t * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t: number) => {
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const rand = (seed: number) => {
  const x = Math.sin(seed * 999.7) * 10000;
  return x - Math.floor(x);
};
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixColor = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(",")})`;
};

const PARTICLES =
  typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches ? 5 : 9;

/* ================================================================== */
/* engine: a pinned stage whose actors are driven straight from scroll */
/* ================================================================== */

type Frame = { t: number; w: number; h: number; mobile: boolean; resized: boolean };
type Actor = (f: Frame) => void;
type StageCtx = { add: (a: MutableRefObject<Actor>) => () => void; section: MutableRefObject<HTMLElement | null> };

const Ctx = createContext<StageCtx | null>(null);

/** Run `fn` every frame the stage's scroll position changes. Write styles only. */
const useActor = (fn: Actor) => {
  const ctx = useContext(Ctx)!;
  const ref = useRef(fn);
  ref.current = fn;
  useLayoutEffect(() => ctx.add(ref), [ctx]);
};

type Styled = HTMLElement & { _tf?: string; _op?: string };
/** Write transform/opacity, skipping the DOM when nothing changed (keeps idle elements free). */
const set = (node: HTMLElement | null, transform: string, opacity?: number) => {
  const el = node as Styled | null;
  if (!el) return;
  if (opacity !== undefined) {
    const op = opacity < 0.001 ? "0" : opacity > 0.999 ? "1" : opacity.toFixed(3);
    if (el._op !== op) el.style.opacity = el._op = op;
    if (op === "0") return; // invisible: no need to move it
  }
  if (el._tf !== transform) el.style.transform = el._tf = transform;
};

/** Toggle visibility only when it changes (no style writes on idle frames). */
const show = (el: HTMLElement | null, on: boolean) => {
  if (!el) return;
  const v = on ? "1" : "0";
  if (el.dataset.on === v) return;
  el.dataset.on = v;
  el.style.visibility = on ? "" : "hidden";
};

const Stage = ({
  length,
  bg,
  children,
  anchors,
  stageRef,
}: {
  length: number;
  bg: string;
  children: ReactNode;
  anchors?: { id: string; at: number }[];
  stageRef?: MutableRefObject<HTMLDivElement | null>;
}) => {
  const section = useRef<HTMLElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const actors = useRef(new Set<MutableRefObject<Actor>>());
  const last = useRef({ t: -1, w: 0, h: 0, hidden: false, time: 0 });

  const add = useCallback((a: MutableRefObject<Actor>) => {
    actors.current.add(a);
    last.current.t = -1;
    requestTick();
    return () => {
      actors.current.delete(a);
    };
  }, []);
  const ctx = useRef<StageCtx>({ add, section }).current;

  useLayoutEffect(() => {
    installScrollTicker();
    const update = () => {
      const s = section.current;
      const st = stage.current;
      if (!s || !st) return;
      const r = s.getBoundingClientRect();
      const h = st.offsetHeight || window.innerHeight;
      const w = window.innerWidth;
      const far = r.bottom < -h * 0.2 || r.top > h * 1.2;
      const L = last.current;
      if (far !== L.hidden) {
        st.style.visibility = far ? "hidden" : "";
        L.hidden = far;
      }
      if (far) return;
      const target = clamp(-r.top / Math.max(1, s.offsetHeight - h)) * length;
      // Glide toward the scroll position instead of jumping to it. Phones deliver
      // scroll positions unevenly (especially while flicking); easing the story's
      // progress hides that, so the motion stays buttery even when input stutters.
      const now = performance.now();
      const dt = Math.min(50, now - (L.time || now - 16));
      L.time = now;
      let t = target;
      if (L.t >= 0 && Math.abs(target - L.t) < 1.5) {
        t = L.t + (target - L.t) * (1 - Math.exp(-dt / 85));
        if (Math.abs(target - t) < 0.0006) t = target;
        else requestTick();
      }
      const resized = w !== L.w || h !== L.h;
      if (t === L.t && !resized) return;
      L.t = t;
      L.w = w;
      L.h = h;
      const f: Frame = { t, w, h, mobile: w < 768, resized };
      actors.current.forEach((a) => a.current(f));
    };
    const off = onTick(update);
    update();
    return off;
  }, [length]);

  return (
    <Ctx.Provider value={ctx}>
      <section ref={section} className="relative" style={{ height: `${(length + 1) * 100}vh` }}>
        {anchors?.map((a) => (
          <div key={a.id} id={a.id} aria-hidden className="absolute left-0 w-px h-px" style={{ top: `${a.at * 100}vh` }} />
        ))}
        <div
          ref={(el) => {
            stage.current = el;
            if (stageRef) stageRef.current = el;
          }}
          className="sticky top-0 w-full overflow-hidden h-screen"
          style={{ background: bg, contain: "layout paint" }}
        >
          {children}
        </div>
      </section>
    </Ctx.Provider>
  );
};

/* layout shared by the card, the travelling hero sweet and the zoom transitions */
const cardLayout = (f: Pick<Frame, "w" | "h" | "mobile">, k: number) => {
  const { w, h, mobile } = f;
  if (mobile) {
    const cw = Math.max(140, Math.min(w * 0.56, 230, (h * 0.47 - 126) / 1.25));
    const ch = cw * 1.25 + 126;
    return { cx: w / 2 - cw * 0.06, cy: Math.max(96 + ch * 0.68, h * 0.38), cw, ch };
  }
  const cw = Math.max(200, Math.min(w * 0.24, 330, (h * 0.8 - 150) / 1.25));
  const ch = cw * 1.25 + 138;
  const side = FLAVOURS[k]?.split ? 0 : k % 2 === 0 ? 1 : -1;
  return { cx: w / 2 + side * w * 0.19, cy: h * 0.53, cw, ch };
};
/* where the sweet that pops out of the card sits (centre + size), stage px */
const popoutLayout = (f: Pick<Frame, "w" | "h" | "mobile">, k: number) => {
  const c = cardLayout(f, k);
  const size = c.cw * 0.46;
  return { x: c.cx + c.cw * 0.5 + c.cw * 0.1 - size / 2, y: c.cy - c.ch / 2 - c.ch * 0.09 + size / 2, size };
};

/* ================================================================== */
/* hanging tag                                                         */
/* ================================================================== */

const TAG_PINK = "#ec5f8f";
const TAG_ROSE = "#f8cfdc";
const TAG_RASPBERRY = "#c2185b";

const TagShape = ({ small = false }: { small?: boolean }) => {
  const w = small ? 96 : 116;
  const h = small ? 176 : 212;
  return (
    <div style={{ transformStyle: "preserve-3d" }}>
      {[0, 180].map((face) => {
        const back = face === 180;
        const ink = back ? TAG_RASPBERRY : "#fff6f8";
        return (
          <div
            key={face}
            className={`${back ? "absolute inset-0" : "relative"} rounded-md flex flex-col items-center shadow-[0_30px_50px_-20px_rgba(150,30,70,0.55)]`}
            style={{
              width: w,
              height: h,
              background: back ? TAG_ROSE : `linear-gradient(160deg, #f27aa3, ${TAG_PINK} 55%, #d9467a)`,
              transform: `rotateY(${face}deg)`,
              backfaceVisibility: "hidden",
            }}
          >
            {/* punched hole */}
            <div className="mt-3 w-3 h-3 rounded-full" style={{ background: back ? "rgba(194,24,91,.18)" : "rgba(255,255,255,.35)" }} />
            <div className="relative flex-1 w-full">
              <img
                src={back ? logoPink : logoWhite}
                alt={back ? "" : "Piacere Sweets"}
                draggable={false}
                className="absolute left-1/2 top-1/2 max-w-none h-auto select-none"
                style={{ width: small ? 132 : 158, transform: "translate(-50%,-50%) rotate(-90deg)" }}
              />
            </div>
            <div className="mb-3 text-[7px] uppercase tracking-[0.3em] font-body" style={{ color: ink, opacity: 0.6 }}>
              handmade
            </div>
          </div>
        );
      })}
    </div>
  );
};

const HangingTag = ({ mode }: { mode: "start" | "end" }) => {
  const { t: tr } = useLang();
  const lift = useRef<HTMLDivElement>(null);
  const spin = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  useActor(({ t }) => {
    let l: number;
    let s: number;
    if (mode === "start") {
      s = easeInOut(seg(t, 0.05, 1.0)) * 540;
      l = easeIn(seg(t, 0.85, TAG_END)) * -120;
    } else {
      l = (1 - easeOut(seg(t, 0.05, 0.75))) * -120;
      s = (1 - easeInOut(seg(t, 0.15, 1.15))) * -540;
    }
    show(lift.current, mode === "end" || t < TAG_END + 0.05);
    set(lift.current, `translate3d(-50%, ${l.toFixed(2)}vh, 0)`);
    set(spin.current, `rotateY(${s.toFixed(1)}deg)`);
    if (hint.current) hint.current.style.opacity = mode === "start" ? String(1 - seg(t, 0, 0.2)) : "0";
  });
  return (
    <>
      <div ref={lift} className="absolute left-1/2 top-0 z-20 will-change-transform">
        <div className="tag-swing" style={{ transformOrigin: "50% 0", perspective: "800px" }}>
          <div className="mx-auto w-px bg-[#d9467a]/50" style={{ height: mode === "start" ? "34vh" : "30vh" }} />
          <div ref={spin} style={{ transformStyle: "preserve-3d", marginTop: -2 }}>
            <TagShape small={mode === "end"} />
          </div>
        </div>
      </div>
      {mode === "start" && (
        <p
          ref={hint}
          className="absolute inset-x-0 text-center font-body text-[10px] uppercase tracking-[0.35em] text-cocoa/60"
          style={{ bottom: "calc(2rem + 100vh - 100dvh)" }}
        >
          {tr("story.scroll")} ↓
        </p>
      )}
    </>
  );
};

/* ================================================================== */
/* intro: sweets drop in, the word rises, then everything bursts       */
/* ================================================================== */

const DROP_DESKTOP = [
  { x: -0.33, y: -0.12, r: -18, s: 0.95 },
  { x: -0.2, y: -0.22, r: 12, s: 0.85 },
  { x: -0.07, y: -0.1, r: -8, s: 1.05 },
  { x: 0.07, y: -0.24, r: 16, s: 0.8 },
  { x: 0.2, y: -0.1, r: -14, s: 1 },
  { x: 0.33, y: -0.2, r: 22, s: 0.85 },
];
const DROP_MOBILE = [
  { x: -0.3, y: -0.08, r: -18, s: 0.95 },
  { x: 0, y: -0.13, r: 12, s: 0.85 },
  { x: 0.3, y: -0.07, r: -8, s: 1 },
  { x: -0.2, y: 0.08, r: 16, s: 0.9 },
  { x: 0.1, y: 0.05, r: -14, s: 1.05 },
  { x: 0.34, y: 0.11, r: 22, s: 0.8 },
];

const Intro = ({ sweets }: { sweets: StorySweet[] }) => {
  const { t: tr } = useLang();
  const root = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLImageElement | null)[]>([]);
  const heroIndex = Math.max(0, sweets.findIndex((s) => s.id === FLAVOURS[0].id));

  useActor((f) => {
    const { t, w, h, mobile, resized } = f;
    const on = t > 0.8 && t < fStart(0) + FL * 0.4;
    show(root.current, on);
    if (!on) return;

    const rise = easeOut(seg(t, 1.35, 2.15));
    const burst = easeIn(seg(t, 2.55, 3.2));
    const wordFade = seg(t, 2.7, 3.05);
    set(
      word.current,
      `translate3d(0, ${((1 - rise) * 55 - burst * 18).toFixed(2)}vh, 0)`,
      rise * (1 - wordFade),
    );
    const ti = seg(t, 1.85, 2.2) * (1 - seg(t, 2.45, 2.7));
    set(text.current, `translate3d(0, ${((1 - ti) * 24).toFixed(1)}px, 0)`, ti);

    const spots = mobile ? DROP_MOBILE : DROP_DESKTOP;
    const base = mobile ? Math.min(w * 0.2, 92) : Math.min(w * 0.085, 130, h * 0.16);
    const hero = popoutLayout(f, 0);
    const heroHandover = seg(t, fStart(0) + FL * 0.2, fStart(0) + FL * 0.28);
    sweets.slice(0, 6).forEach((s, i) => {
      const el = items.current[i];
      if (!el) return;
      const sp = spots[i];
      const size = base * sp.s;
      const fall = seg(t, 1.0 + i * 0.07, 1.8 + i * 0.07);
      const ef = easeOutBack(fall);
      const sway = Math.sin(t * 5 + i * 1.7) * 6 * fall;
      let x = w / 2 + sp.x * w;
      let y = h * 0.5 + sp.y * h;
      y = lerp(-size - h * 0.2, y, ef);
      let rot = sp.r + (1 - fall) * (i % 2 ? 90 : -90) + sway;
      let scale = 1;
      let op = fall > 0 ? 1 : 0;
      if (i === heroIndex) {
        const go = easeInOut(seg(t, 2.6, 3.3));
        x = lerp(x, hero.x, go);
        y = lerp(y, hero.y, go);
        scale = lerp(1, hero.size / size, go);
        rot = lerp(rot, -12, go);
        op *= 1 - heroHandover;
      } else {
        const dx = (x - w / 2) / w;
        const dy = (y - h / 2) / h;
        x += dx * w * burst * 2.2;
        y += dy * h * burst * 2.2 - burst * h * 0.1;
        scale = 1 + burst * 1.4;
        rot += burst * (i % 2 ? 120 : -120);
        op *= 1 - seg(t, 2.8, 3.15);
      }
      if (resized || !el.style.width) {
        el.style.width = `${size}px`;
        el.style.height = `${size}px`;
      }
      set(
        el,
        `translate3d(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
        op,
      );
      // half the sweets sit in front of the word, half behind it
      const z = i === heroIndex && t > 2.6 ? "12" : i % 2 ? "6" : "2";
      if (el.style.zIndex !== z) el.style.zIndex = z;
    });
  });

  return (
    <div ref={root} className="absolute inset-0">
      <div
        ref={word}
        className="absolute inset-x-0 flex justify-center pointer-events-none z-[4] will-change-transform"
        style={{ top: "auto", bottom: "calc(4vh + 100vh - 100dvh)" }}
      >
        <img src={logoPink} alt="Piacere Sweets" className="select-none w-[78vw] md:w-[44vw] max-w-[760px] h-auto" draggable={false} />
      </div>

      {sweets.slice(0, 6).map((s, i) => (
        <img
          key={s.id}
          ref={(el) => (items.current[i] = el)}
          src={CUTOUT[s.id] ?? s.img}
          alt={s.name}
          decoding="async"
          draggable={false}
          className="absolute left-0 top-0 object-contain select-none will-change-transform"
          style={{ opacity: 0 }}
        />
      ))}

      <div
        ref={text}
        className="absolute left-6 md:left-12 top-24 md:top-28 max-w-[15rem] md:max-w-xs z-10 will-change-transform"
        style={{ opacity: 0 }}
      >
        <p className="font-display font-bold text-cocoa text-xl md:text-2xl leading-tight">
          {tr("hero.title1")} {tr("hero.title2")} {tr("hero.title3")}
        </p>
        <p className="font-body text-cocoa/70 text-sm mt-2">{tr("hero.sub")}</p>
        <a
          href="#request"
          className="inline-block mt-4 px-6 py-2.5 rounded-full bg-cocoa text-cream text-[10px] uppercase tracking-[0.25em] hover:bg-terracotta transition-colors"
        >
          {tr("hero.cta")}
        </a>
      </div>
    </div>
  );
};

/* ================================================================== */
/* flavour chapters                                                    */
/* ================================================================== */

const ParticleShape = ({ kind, size }: { kind: Particle; size: number }) => {
  const base: CSSProperties = { width: size, height: size };
  switch (kind) {
    case "chunk":
      return (
        <div
          style={{
            ...base,
            height: size * 0.78,
            borderRadius: size * 0.14,
            transform: "skew(-8deg)",
            background: "linear-gradient(145deg,#7a4630,#3a2015 70%)",
            boxShadow: "inset 3px 3px 0 rgba(255,255,255,.14), 0 14px 20px -10px rgba(40,20,10,.6)",
          }}
        />
      );
    case "peach":
      return (
        <div
          style={{
            ...base,
            borderRadius: "50%",
            background: "radial-gradient(circle at 35% 30%,#ffd9b5,#f59a6b 55%,#d8573a)",
            boxShadow: "0 16px 24px -12px rgba(160,60,30,.5)",
          }}
        />
      );
    case "ring":
      return (
        <div
          style={{
            ...base,
            borderRadius: "50%",
            border: `${size * 0.27}px solid #c98a4b`,
            boxShadow: "0 14px 20px -10px rgba(120,60,20,.5), inset 0 2px 0 rgba(255,255,255,.35)",
          }}
        />
      );
    case "walnut":
      return (
        <div
          style={{
            ...base,
            height: size * 0.8,
            borderRadius: "50% 50% 45% 45%",
            background: "radial-gradient(circle at 40% 35%,#d8ab7c,#a46c3e 60%,#6e4224)",
            boxShadow: "inset 0 0 0 2px rgba(90,50,25,.25), 0 14px 22px -10px rgba(80,45,20,.5)",
          }}
        />
      );
    case "moon":
      return (
        <div
          style={{
            ...base,
            borderRadius: "50%",
            boxShadow: `${size * 0.22}px ${size * 0.08}px 0 0 #c9954e`,
            transform: "rotate(-30deg)",
          }}
        />
      );
    case "bean":
      return (
        <div
          style={{
            ...base,
            height: size * 0.68,
            borderRadius: "50%",
            background: "radial-gradient(circle at 40% 30%,#8a5a3c,#4a2c1d 65%,#2b170e)",
            boxShadow: "0 12px 18px -8px rgba(0,0,0,.6)",
            position: "relative",
          }}
        >
          <div className="absolute inset-y-[18%] left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-black/40" />
        </div>
      );
  }
};

/* What the real @piaceresweets posts show (no follower names, only public counts). */
type PostInfo = { caption?: string; likes?: number; comments?: number; shares?: number; date?: string; slides?: number };
const POSTS: Record<string, PostInfo> = {
  "truffle-roll": { caption: "Truffle Roll ✨", likes: 43, shares: 4, date: "1 May" },
  "coffee-beans": { caption: "✨ Caffe beans ☕", likes: 46, shares: 6, date: "1 May" },
  peaches: { caption: "Peaches 🍑", likes: 44, comments: 1, shares: 3 },
  walnuts: { caption: "Walnuts ✨", likes: 59, shares: 14, date: "3 May", slides: 2 },
  crescents: { likes: 29, shares: 1, date: "24 May" },
};

const Count = ({ n }: { n?: number }) => (n ? <span className="text-[12px] md:text-[13px] font-semibold tabular-nums">{n}</span> : null);

const InstaCard = ({ sweet }: { sweet: StorySweet; k: number }) => {
  const post = POSTS[sweet.id] ?? {};
  return (
    <div className="rounded-[1.1rem] md:rounded-[1.3rem] overflow-hidden bg-[#0c1014] text-[#f5f5f5] shadow-[0_40px_70px_-25px_rgba(30,15,10,.6)] font-body">
      {/* header */}
      <div className="flex items-center gap-2.5 h-11 md:h-12 px-3">
        <img src={avatar} alt="piaceresweets" className="w-7 h-7 md:w-8 md:h-8 rounded-full ring-2 ring-[#3a3f45] ring-offset-1 ring-offset-[#0c1014]" />
        <span className="font-semibold text-[12px] md:text-[13px]">piaceresweets</span>
        <span className="ml-auto flex flex-col gap-[4px] items-end" aria-hidden>
          <span className="block w-4 h-[2px] rounded bg-[#f5f5f5]" />
          <span className="block w-3 h-[2px] rounded bg-[#f5f5f5]" />
        </span>
      </div>
      {/* photo */}
      <a
        href="https://www.instagram.com/piaceresweets"
        target="_blank"
        rel="noreferrer"
        className="block aspect-[4/5] bg-[#1c1f23]"
      >
        <img src={sweet.img} alt={sweet.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
      </a>
      {/* actions */}
      <div className="relative flex items-center gap-3 h-10 md:h-11 px-3">
        <span className="flex items-center gap-1"><Heart className="w-[19px] h-[19px]" strokeWidth={2} /><Count n={post.likes} /></span>
        <span className="flex items-center gap-1"><MessageCircle className="w-[18px] h-[18px]" strokeWidth={2} /><Count n={post.comments} /></span>
        <Repeat2 className="w-[19px] h-[19px]" strokeWidth={2} />
        <span className="flex items-center gap-1"><Send className="w-[17px] h-[17px]" strokeWidth={2} /><Count n={post.shares} /></span>
        {post.slides && (
          <span className="absolute left-1/2 -translate-x-1/2 top-1 flex gap-1" aria-hidden>
            {Array.from({ length: post.slides }, (_, i) => (
              <span key={i} className={`w-1.5 h-1.5 rounded-full ${i ? "bg-[#555]" : "bg-[#5b6cff]"}`} />
            ))}
          </span>
        )}
        <Bookmark className="w-[18px] h-[18px] ml-auto" strokeWidth={2} />
      </div>
      {/* caption + date */}
      <div className="px-3 pb-3 h-[42px] md:h-[46px]">
        <p className="text-[12px] md:text-[13px] leading-tight truncate">
          <b className="font-semibold">piaceresweets</b> {post.caption ?? sweet.name}
        </p>
        {post.date && <p className="text-[10px] md:text-[11px] text-[#a8a8a8] mt-1">{post.date}</p>}
      </div>
    </div>
  );
};

const FlavourChapter = ({
  flavour,
  sweet,
  k,
  onAdd,
}: {
  flavour: Flavour;
  sweet: StorySweet;
  k: number;
  onAdd: (id: string) => void;
}) => {
  const { t: tr } = useLang();
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const lines = useRef<(HTMLElement | null)[]>([]);
  const halves = useRef<(HTMLDivElement | null)[]>([]);
  const parts = useRef<(HTMLDivElement | null)[]>([]);
  const S = fStart(k);
  const side = k % 2 === 0 ? 1 : -1; // 1: card on the right, text on the left

  const particles = Array.from({ length: PARTICLES }, (_, i) => {
    const r1 = rand(k * 31 + i + 1);
    const r2 = rand(k * 17 + i * 3 + 2);
    const r3 = rand(k * 7 + i * 11 + 3);
    return { x: r1, y: r2, depth: 0.35 + r3 * 1.25, size: 16 + r3 * 40, rot: r1 * 360 };
  });

  useActor((f) => {
    const { t, w, h, mobile, resized } = f;
    const u = (t - S) / FL;
    const on = u > -0.32 && u < 1.02;
    show(root.current, on);
    if (!on) return;

    const enter = easeOut(seg(u, k === 0 ? 0 : -0.03, 0.22));
    const exit = seg(u, 0.74, 0.93);

    /* card */
    const c = cardLayout(f, k);
    if (card.current) {
      if (resized || !card.current.style.width) card.current.style.width = `${c.cw}px`;
      const dy = (1 - enter) * h * 0.7 + (0.5 - u) * h * 0.06 - easeIn(exit) * h * 0.35;
      const ry = (flavour.split ? 0 : side) * -16 + (u - 0.5) * -26;
      set(
        card.current,
        `translate3d(${(c.cx - c.cw / 2).toFixed(1)}px, ${(c.cy - c.ch / 2 + dy).toFixed(1)}px, 0) rotateY(${ry.toFixed(2)}deg) rotateX(${(6 - u * 9).toFixed(2)}deg) rotateZ(${((u - 0.5) * 5 * side).toFixed(2)}deg)`,
        clamp(enter * 2.5) * (1 - seg(u, 0.86, 0.96)),
      );
    }
    /* the sweet popping out of the post */
    const popIn = k === 0 ? seg(u, 0.2, 0.28) : easeOutBack(seg(u, 0.06, 0.28));
    set(
      pop.current,
      `translate3d(0, ${((0.5 - u) * -26).toFixed(1)}px, 0) rotate(${(-12 + (u - 0.5) * 30).toFixed(1)}deg) scale(${(k === 0 ? 1 : 0.4 + popIn * 0.6).toFixed(3)})`,
      k === 0 ? popIn : clamp(popIn * 3),
    );

    /* text lines, staggered */
    lines.current.forEach((el, i) => {
      if (!el) return;
      const e = easeOut(seg(u, 0.02 + i * 0.03, 0.2 + i * 0.03));
      const x = (1 - e) * 40 * (mobile ? 0 : -side);
      const y = (1 - e) * (mobile ? 26 : 14) - exit * 30;
      set(el, `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`, e * (1 - exit));
    });

    /* giant split word around the card (desktop) */
    if (flavour.split) {
      halves.current.forEach((el, i) => {
        if (!el) return;
        if (resized || !el.style.fontSize) {
          const room = (w - c.cw) / 2 - 36;
          el.style.width = `${Math.max(0, room)}px`;
          el.style.fontSize = `${Math.min(w * 0.16, room / (flavour.split![i].length * 0.56))}px`;
          el.style.top = `${c.cy}px`;
          el.style[i ? "left" : "right"] = `${w / 2 + c.cw / 2 + 18}px`;
        }
        const e = easeOut(seg(u, 0.04, 0.3));
        const dx = (1 - e) * (i ? 1 : -1) * w * 0.12 + (u - 0.5) * (i ? 1 : -1) * w * 0.03;
        set(el, `translate3d(${dx.toFixed(1)}px, -50%, 0)`, e * (1 - exit));
      });
    }

    /* flying pieces with depth */
    const pin = (k === 0 ? clamp(seg(u, -0.28, 0.05) * 1.4) : seg(u, -0.02, 0.12)) * (1 - seg(u, 0.84, 1));
    parts.current.forEach((el, i) => {
      if (!el) return;
      const p = particles[i];
      const y = (0.5 - u) * 130 * p.depth;
      const burstIn = k === 0 ? (1 - easeOut(seg(u, -0.3, 0.1))) * 40 * (p.x - 0.5) : 0;
      set(
        el,
        `translate3d(${burstIn.toFixed(1)}vw, ${y.toFixed(1)}vh, 0) rotate(${(p.rot + u * 300 * p.depth).toFixed(1)}deg) scale(${(0.6 + p.depth * 0.5).toFixed(3)})`,
        pin,
      );
    });

  });

  const chips = tr(`story.chips.${flavour.id}`).split("|");
  const ink = flavour.dark ? flavour.ink : "#2a1a13";
  const textBlock = flavour.split
    ? "md:left-12 md:bottom-12 md:w-[30vw]"
    : side === 1
      ? "md:left-[7vw] md:top-1/2 md:-translate-y-1/2 md:w-[34vw]"
      : "md:left-[57vw] md:top-1/2 md:-translate-y-1/2 md:w-[34vw]";
  const L = (i: number) => (el: HTMLElement | null) => (lines.current[i] = el);

  return (
    <div ref={root} className="absolute inset-0" style={{ visibility: "hidden", perspective: "1400px" }}>
      {/* flying pieces */}
      {particles.map((p, i) => (
        <div
          key={i}
          ref={(el) => (parts.current[i] = el)}
          className="absolute pointer-events-none will-change-transform"
          style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, zIndex: p.depth > 1.1 ? 9 : 1, opacity: 0 }}
        >
          <ParticleShape kind={flavour.particle} size={p.size} />
        </div>
      ))}

      {/* giant split word (desktop) */}
      {flavour.split &&
        flavour.split.map((part, i) => (
          <div
            key={part}
            ref={(el) => (halves.current[i] = el)}
            className="hidden md:block absolute font-display font-black leading-none tracking-[-0.06em] whitespace-nowrap select-none pointer-events-none will-change-transform z-[2]"
            style={{ color: flavour.ink, textAlign: i ? "left" : "right", opacity: 0 }}
          >
            {part}
          </div>
        ))}

      {/* social post with the sweet popping out of it */}
      <div
        ref={card}
        className="absolute left-0 top-0 z-[5] will-change-transform"
        style={{ opacity: 0 }}
      >
        <InstaCard sweet={sweet} k={k} />
        <div
          ref={pop}
          className="absolute pointer-events-none will-change-transform"
          style={{ width: "46%", right: "-10%", top: "-9%", opacity: 0 }}
        >
          <div className="pop-float">
            <img src={CUTOUT[sweet.id] ?? sweet.img} alt="" decoding="async" draggable={false} className="w-full h-auto select-none" />
          </div>
        </div>
      </div>

      {/* copy */}
      <div
        className={`absolute left-6 right-24 md:right-auto z-10 bottom-[calc(1.75rem+100vh-100dvh)] ${flavour.split ? "" : "md:bottom-auto"} ${textBlock}`}
      >
        <p ref={L(0)} className="font-body text-[10px] uppercase tracking-[0.3em]" style={{ color: ink, opacity: 0 }}>
          0{k + 1} / 0{FLAVOURS.length} · {tr(`story.kind.${flavour.id}`)}
        </p>
        <h3
          ref={L(1)}
          className={`font-display font-black leading-[0.85] tracking-[-0.05em] mt-2 text-[3.3rem] md:text-[clamp(4rem,8.5vw,9rem)] ${flavour.split ? "md:hidden" : ""}`}
          style={{ color: flavour.ink, opacity: 0 }}
        >
          {flavour.word}
        </h3>
        <p
          ref={L(2)}
          className="font-body text-[13px] md:text-sm mt-2 md:mt-4 max-w-sm leading-relaxed line-clamp-2 md:line-clamp-none"
          style={{ color: ink, opacity: 0 }}
        >
          <b className="font-semibold">{sweet.name}.</b> {sweet.desc}
        </p>
        <div ref={L(3)} className="flex flex-wrap gap-1.5 mt-3 max-md:[@media(max-height:740px)]:hidden" style={{ opacity: 0 }}>
          {chips.map((c) => (
            <span
              key={c}
              className="px-2.5 py-1 rounded-full text-[10px] font-body border"
              style={{ color: ink, borderColor: flavour.dark ? "rgba(236,217,191,.3)" : "rgba(42,26,19,.18)" }}
            >
              {c}
            </span>
          ))}
        </div>
        <div ref={L(4)} style={{ opacity: 0 }}>
          <button
            type="button"
            onClick={(e) => {
              onAdd(sweet.id);
              const label = e.currentTarget.querySelector<HTMLSpanElement>("[data-label]");
              if (!label) return;
              label.textContent = tr("story.added");
              window.setTimeout(() => (label.textContent = tr("story.add")), 1400);
            }}
            className="mt-4 inline-flex items-center gap-3 pl-5 pr-1.5 py-1.5 rounded-full whitespace-nowrap text-[10px] md:text-[11px] uppercase tracking-[0.16em] md:tracking-[0.2em] font-body transition-transform active:scale-95"
            style={{ background: flavour.dark ? flavour.ink : "#2a1a13", color: flavour.dark ? "#2a1a13" : "#fff" }}
          >
            <span data-label>
              {tr("story.add")}
            </span>
            <span
              className="px-2.5 py-1.5 rounded-full tabular-nums normal-case tracking-normal text-[11px]"
              style={{ background: flavour.dark ? "#2a1a13" : "rgba(255,255,255,.16)", color: flavour.dark ? flavour.ink : "#fff" }}
            >
              €{(sweet.price * 10).toFixed(2)}
            </span>
          </button>
        </div>
      </div>

    </div>
  );
};

/* ================================================================== */
/* it's in the box                                                     */
/* ================================================================== */

const BoxChapter = ({ sweets, total }: { sweets: StorySweet[]; total: number }) => {
  const { t: tr } = useLang();
  const root = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const slip = useRef<HTMLDivElement>(null);
  const stamps = useRef<(HTMLDivElement | null)[]>([]);
  const drops = useRef<(HTMLImageElement | null)[]>([]);

  useActor(({ t, h }) => {
    const u = (t - BOX_START) / BOX_LEN;
    const on = u > -0.08;
    show(root.current, on);
    if (!on) return;
    const ti = easeOut(seg(u, 0.02, 0.2));
    set(text.current, `translate3d(0, ${((1 - ti) * 30).toFixed(1)}px, 0)`, ti);
    const bi = easeOut(seg(u, 0.04, 0.28));
    set(box.current, `translate3d(0, ${((1 - bi) * h * 0.6).toFixed(1)}px, 0) rotate(${((u - 0.5) * -6).toFixed(2)}deg)`, clamp(bi * 3));

    // receipt prints out of a slot, then curls a little
    const pr = easeInOut(seg(u, 0.22, 0.62));
    set(paper.current, `translate3d(0, ${((pr - 1) * 100).toFixed(2)}%, 0)`);
    set(slip.current, `rotate(${(-4 + pr * 7).toFixed(2)}deg)`, clamp(seg(u, 0.16, 0.24)));
    stamps.current.forEach((el, i) => {
      if (!el) return;
      const s = easeOutBack(seg(u, 0.5 + i * 0.06, 0.6 + i * 0.06));
      set(el, `rotate(${-14 + i * 11}deg) scale(${s.toFixed(3)})`, clamp(s * 2));
    });

    // sweets drop into the box one by one
    drops.current.forEach((el, i) => {
      if (!el) return;
      const d = seg(u, 0.3 + i * 0.065, 0.46 + i * 0.065);
      const y = lerp(-h * 0.9, 0, easeIn(d));
      set(el, `translate3d(0, ${y.toFixed(1)}px, 0) rotate(${(i * 47 + d * 160).toFixed(1)}deg)`, d > 0 ? 1 : 0);
    });
  });

  return (
    <div ref={root} className="absolute inset-0" style={{ visibility: "hidden" }}>
      {/* title */}
      <div
        ref={text}
        className="absolute inset-x-6 top-24 text-center md:inset-x-auto md:left-[36vw] md:top-[30vh] md:w-[28vw] md:text-left z-10"
        style={{ opacity: 0 }}
      >
        <h2 className="font-display font-black text-cocoa text-5xl md:text-7xl leading-[0.9] tracking-[-0.04em]">
          {tr("story.boxTitle1")}
          <br />
          {tr("story.boxTitle2")}
        </h2>
        <p className="font-body text-cocoa/65 text-sm mt-4 max-w-xs mx-auto md:mx-0">{tr("story.boxBody")}</p>
        <a
          href="#request"
          className="inline-block mt-6 px-7 py-3 rounded-full bg-cocoa text-cream text-[11px] uppercase tracking-[0.25em] hover:bg-terracotta transition-colors"
        >
          {tr("story.boxCta")}
        </a>
      </div>

      {/* receipt printing out of a slot */}
      <div className="absolute left-5 w-[42vw] max-w-[190px] bottom-[calc(6.5rem+100vh-100dvh)] md:bottom-auto md:left-[8vw] md:top-[14vh] md:w-[220px] md:max-w-none z-20">
        <div ref={slip} className="relative will-change-transform" style={{ opacity: 0, transformOrigin: "50% 0" }}>
          <div className="h-2.5 rounded-full bg-[#2a1a13] shadow-md relative z-10" />
          <div className="overflow-hidden -mt-1 mx-2">
            <div ref={paper} className="bg-white text-[#2a1a13] font-body px-4 pt-4 pb-3 will-change-transform">
              <img src={logoPink} alt="Piacere Sweets" className="w-[96px] h-auto -ml-1" />
              <p className="text-[8px] uppercase tracking-[0.25em] opacity-50 mt-1">{tr("story.handmade")}</p>
              <div className="border-t border-dashed border-black/20 my-2" />
              {sweets.slice(0, 4).map((s) => (
                <div key={s.id} className="flex justify-between text-[9px] leading-5">
                  <span className="truncate pr-2">{s.name} ×10</span>
                  <span className="tabular-nums">€{(s.price * 10).toFixed(2)}</span>
                </div>
              ))}
              <div className="border-t border-dashed border-black/20 my-2" />
              <div className="flex justify-between text-[10px] font-medium">
                <span>{tr("box.total")}</span>
                <span className="tabular-nums">€{total.toFixed(2)}</span>
              </div>
              <div
                className="h-6 mt-2"
                style={{ background: "repeating-linear-gradient(90deg,#2a1a13 0 2px,transparent 2px 4px,#2a1a13 4px 5px,transparent 5px 8px)" }}
              />
              <p className="text-center text-[8px] tracking-[0.3em] mt-1 opacity-60">{tr("box.thanks")}</p>
            </div>
          </div>
          {["×10", "♥"].map((s, i) => (
            <div
              key={s}
              ref={(el) => (stamps.current[i] = el)}
              className="absolute w-11 h-11 rounded-full flex items-center justify-center font-display font-black text-sm text-white shadow-lg"
              style={{ background: i ? "#e14e6a" : "#2a1a13", right: i ? -14 : "auto", left: i ? "auto" : -16, top: i ? "62%" : "34%", opacity: 0 }}
            >
              {s}
            </div>
          ))}
        </div>
      </div>

      {/* open box with sweets dropping in */}
      <div className="absolute right-4 w-[50vw] max-w-[250px] bottom-[calc(8rem+100vh-100dvh)] md:bottom-auto md:right-[8vw] md:top-[22vh] md:w-[330px] md:max-w-none aspect-square">
        <div ref={box} className="absolute inset-0 will-change-transform" style={{ opacity: 0 }}>
          <div className="absolute inset-x-[6%] top-[28%] h-[30%] rounded-t-md" style={{ background: "#3a2219" }} />
          {sweets.slice(0, 6).map((s, i) => (
            <img
              key={s.id}
              ref={(el) => (drops.current[i] = el)}
              src={CUTOUT[s.id] ?? s.img}
              alt=""
              className="absolute w-[24%] will-change-transform"
              style={{ left: `${12 + (i % 3) * 26}%`, top: `${i < 3 ? 26 : 33}%`, opacity: 0 }}
            />
          ))}
          <div
            className="absolute inset-x-0 bottom-[6%] h-[50%] flex items-center justify-center"
            style={{ background: "linear-gradient(#5a3424,#45291d)", clipPath: "polygon(0 0,100% 0,94% 100%,6% 100%)" }}
          >
            <img src={logoWhite} alt="Piacere Sweets" className="w-[62%] h-auto" draggable={false} />
          </div>
          <div className="absolute inset-x-0 top-[44%] h-[3%] rounded-full" style={{ background: "#6b3f2c" }} />
          <div className="absolute inset-x-[10%] -bottom-[2%] h-[8%] rounded-[50%] bg-black/20 -z-10" />
        </div>
      </div>
    </div>
  );
};

/* ================================================================== */
/* zoom-through: the next sweet flies into the camera and fills it     */
/* ================================================================== */

const Zooms = ({ chapters }: { chapters: Flavour[] }) => {
  const roots = useRef<(HTMLDivElement | null)[]>([]);
  const zooms = useRef<(HTMLDivElement | null)[]>([]);
  const washes = useRef<(HTMLDivElement | null)[]>([]);
  useActor(({ t, w, h }) => {
    chapters.forEach((_, k) => {
      const E = fStart(k + 1);
      const z = seg(t, E - FL * 0.2, E);
      const on = t > E - FL * 0.2 && t < E + 0.14;
      show(roots.current[k], on);
      if (!on) return;
      const side = k % 2 === 0 ? 1 : -1;
      const s = 0.03 + 1.6 * Math.pow(z, 2.6);
      const fromX = side * w * 0.22 * (1 - easeOut(z));
      const fromY = h * 0.25 * (1 - easeOut(z));
      set(
        zooms.current[k],
        `translate3d(${fromX.toFixed(1)}px, ${fromY.toFixed(1)}px, 0) rotate(${(z * 90).toFixed(1)}deg) scale(${s.toFixed(4)})`,
        1 - seg(t, E, E + 0.05),
      );
      const wash = washes.current[k];
      if (wash) wash.style.opacity = (seg(t, E - FL * 0.06, E - 0.01) * (1 - seg(t, E + 0.01, E + 0.12))).toFixed(3);
    });
  });
  return (
    <>
      {chapters.map((f, k) => {
        const next = chapters[k + 1];
        return (
          <div key={f.id} ref={(el) => (roots.current[k] = el)} className="absolute inset-0 pointer-events-none z-30" style={{ visibility: "hidden" }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <div ref={(el) => (zooms.current[k] = el)} className="will-change-transform shrink-0" style={{ width: "140vmax", height: "140vmax" }}>
                {next ? (
                  <div
                    className="w-full h-full rounded-full"
                    style={{ background: `radial-gradient(circle at 35% 30%, ${next.bg} 0%, ${next.ink} 75%)` }}
                  />
                ) : (
                  <div className="w-full h-full rounded-[14%] bg-cocoa flex items-center justify-center shadow-2xl">
                    <img src={logoWhite} alt="" className="w-[62%] h-auto" draggable={false} />
                  </div>
                )}
              </div>
            </div>
            <div ref={(el) => (washes.current[k] = el)} className="absolute inset-0" style={{ background: next ? next.bg : BOX_BG, opacity: 0 }} />
          </div>
        );
      })}
    </>
  );
};

/* ================================================================== */
/* stage background + progress dots                                    */
/* ================================================================== */

const Backdrop = ({ stage }: { stage: MutableRefObject<HTMLDivElement | null> }) => {
  const last = useRef("");
  useActor(({ t }) => {
    let c: string;
    if (t < 2.8) c = CREAM;
    else if (t < F0) c = mixColor(CREAM, FLAVOURS[0].bg, seg(t, 2.8, F0));
    else if (t >= BOX_START) c = BOX_BG;
    else c = FLAVOURS[Math.min(FLAVOURS.length - 1, Math.floor((t - F0) / FL))].bg;
    if (c !== last.current && stage.current) {
      stage.current.style.background = c;
      last.current = c;
    }
  });
  return null;
};

const Dots = () => {
  const { t: tr } = useLang();
  const ctx = useContext(Ctx)!;
  const nav = useRef<HTMLDivElement>(null);
  const marks = [
    { at: 1.9, label: tr("story.intro"), dark: false },
    ...FLAVOURS.map((f, k) => ({ at: fStart(k) + FL * 0.4, label: f.word, dark: !!f.dark })),
    { at: BOX_START + BOX_LEN * 0.6, label: tr("box.receipt"), dark: false },
  ];
  const state = useRef("");
  useActor(({ t }) => {
    const el = nav.current;
    if (!el) return;
    let active = 0;
    marks.forEach((m, i) => {
      if (t >= m.at - FL * 0.45) active = i;
    });
    const key = `${t > 1.2}|${active}`;
    if (key === state.current) return;
    state.current = key;
    el.style.opacity = t > 1.2 ? "1" : "0";
    el.dataset.dark = marks[active].dark ? "1" : "";
    Array.from(el.children).forEach((c, i) => ((c as HTMLElement).dataset.active = i === active ? "1" : ""));
  });
  const go = (at: number) => {
    const s = ctx.section.current;
    if (!s) return;
    const range = s.offsetHeight - window.innerHeight;
    scrollToY(s.offsetTop + (at / STORY_LEN) * range);
  };
  return (
    <div
      ref={nav}
      className="story-dots absolute right-2.5 md:right-6 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-2.5 transition-opacity duration-500"
      style={{ opacity: 0 }}
    >
      {marks.map((m) => (
        <button key={m.label} type="button" onClick={() => go(m.at)} aria-label={m.label} className="group relative flex items-center justify-end">
          <span className="story-dot-label">{m.label}</span>
          <span className="story-dot" />
        </button>
      ))}
    </div>
  );
};

/* ================================================================== */
/* the whole story                                                     */
/* ================================================================== */

const ScrollStory = ({ sweets, onAdd }: { sweets: StorySweet[]; onAdd: (id: string) => void }) => {
  const byId = Object.fromEntries(sweets.map((s) => [s.id, s]));
  const receiptTotal = sweets.slice(0, 4).reduce((sum, s) => sum + s.price * 10, 0);
  const stage = useRef<HTMLDivElement | null>(null);
  const chapters = FLAVOURS.filter((f) => byId[f.id]);

  return (
    <Stage
      length={STORY_LEN}
      bg={CREAM}
      stageRef={stage}
      anchors={[
        { id: "story", at: 1.9 },
        { id: "menu", at: fStart(0) + FL * 0.4 },
      ]}
    >
      <Backdrop stage={stage} />
      <HangingTag mode="start" />
      <Intro sweets={sweets} />
      {chapters.map((f, k) => (
        <FlavourChapter key={f.id} flavour={f} sweet={byId[f.id]} k={k} onAdd={onAdd} />
      ))}
      <BoxChapter sweets={sweets} total={receiptTotal} />
      <Zooms chapters={chapters} />
      <Dots />
    </Stage>
  );
};

export const EndTag = () => (
  <Stage length={1.3} bg={CREAM}>
    <HangingTag mode="end" />
  </Stage>
);

export default ScrollStory;
