import { CSSProperties, ReactNode, RefObject, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLang } from "@/i18n/LanguageContext";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

export type StorySweet = { id: string; img: string; name: string; desc: string; price: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Progress (0 → 1) of a tall section while its sticky child is pinned. */
const useProgress = (ref: RefObject<HTMLElement>) => {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = r.height - vh;
      if (r.bottom < -vh || r.top > vh * 2) return; // off-screen: skip work
      const next = clamp(total > 0 ? -r.top / total : 0);
      // flushSync: apply the new frame right now, before the browser paints,
      // so the animation never trails one frame behind the scroll position.
      flushSync(() => setP((prev) => (Math.abs(prev - next) < 0.0005 ? prev : next)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref]);
  return p;
};

const Scene = ({
  height,
  bg,
  children,
  id,
}: {
  height: string;
  bg: string;
  id?: string;
  children: (p: number) => ReactNode;
}) => {
  const ref = useRef<HTMLElement>(null);
  const p = useProgress(ref);
  return (
    <section ref={ref} id={id} className="relative" style={{ height, background: bg, contentVisibility: "auto" }}>
      <div
        className="sticky top-0 h-[100svh] w-full overflow-hidden"
        style={{ perspective: "1200px", contain: "layout paint" }}
      >
        {children(p)}
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* 1 · hanging tag                                                     */
/* ------------------------------------------------------------------ */

const Tag = ({ p, small = false }: { p: number; small?: boolean }) => {
  const spin = easeInOut(seg(p, 0.05, 0.9)) * 540;
  const lift = easeInOut(seg(p, 0.6, 1)) * -70;
  const w = small ? 96 : 120;
  const h = small ? 176 : 220;
  return (
    <div className="absolute left-1/2 top-0" style={{ transform: `translateX(-50%) translateY(${lift}vh)` }}>
     <div className="tag-swing" style={{ transformOrigin: "50% 0", perspective: "800px" }}>
      <div className="mx-auto w-px bg-cocoa/40" style={{ height: small ? "30vh" : "34vh" }} />
      <div style={{ transform: `rotateY(${spin}deg)`, transformStyle: "preserve-3d" }}>
        {[0, 180].map((face) => (
          <div
            key={face}
            className={`${face ? "absolute inset-0" : "relative"} rounded-md flex flex-col items-center shadow-[0_30px_50px_-20px_hsl(var(--cocoa)/0.6)]`}
            style={{
              width: w,
              height: h,
              background: face ? "hsl(var(--cream))" : "hsl(var(--cocoa))",
              transform: `rotateY(${face}deg)`,
              backfaceVisibility: "hidden",
              marginTop: -2,
            }}
          >
            <div className="mt-3 w-3 h-3 rounded-full" style={{ background: face ? "hsl(var(--cocoa)/0.15)" : "hsl(var(--cream)/0.25)" }} />
            <div
              className="flex-1 flex items-center justify-center font-display font-black tracking-tight"
              style={{
                writingMode: "vertical-rl",
                transform: "rotate(180deg)",
                fontSize: small ? 34 : 44,
                color: face ? "hsl(var(--cocoa))" : "hsl(var(--cream))",
              }}
            >
              {face ? "dolci" : "piacere"}
            </div>
          </div>
        ))}
      </div>
     </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 2 · sweets fall around the giant word                               */
/* ------------------------------------------------------------------ */

const FALL_SPOTS = [
  { x: -30, y: -14, r: -18, s: 1 },
  { x: 6, y: -24, r: 14, s: 0.8 },
  { x: 32, y: -8, r: 24, s: 1.05 },
  { x: -18, y: 16, r: 10, s: 0.85 },
  { x: 20, y: 20, r: -16, s: 0.95 },
  { x: -38, y: 26, r: 28, s: 0.7 },
];

const WordScene = ({ p, sweets }: { p: number; sweets: StorySweet[] }) => {
  const { t } = useLang();
  const word = easeOut(seg(p, 0.25, 0.6));
  const out = seg(p, 0.85, 1);
  return (
    <>
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none"
        style={{ opacity: word * (1 - out) }}
      >
        <span
          className="font-display font-black text-cocoa leading-none tracking-[-0.06em] select-none"
          style={{
            fontSize: "26vw",
            transform: `scale(${1.25 - word * 0.25}) translateY(${(1 - word) * 6}vh)`,
            willChange: "transform",
          }}
        >
          piacere
        </span>
      </div>

      {sweets.slice(0, 6).map((s, i) => {
        const spot = FALL_SPOTS[i];
        const f = easeOut(seg(p, 0.02 + i * 0.05, 0.38 + i * 0.05));
        const drift = (p - 0.5) * 30 * spot.s;
        const y = -120 + (spot.y + 120) * f - drift;
        const size = `clamp(84px, ${22 * spot.s}vw, ${200 * spot.s}px)`;
        return (
          <div
            key={s.id}
            className="absolute left-1/2 top-1/2"
            style={{
              width: size,
              height: size,
              marginLeft: `calc(${size} / -2)`,
              marginTop: `calc(${size} / -2)`,
              transform: `translate3d(${spot.x}vw, ${y}vh, ${i % 2 ? 80 : -40}px) rotate(${spot.r + (1 - f) * 160 + p * 40 * (i % 2 ? 1 : -1)}deg) rotateY(${(p - 0.5) * 50}deg)`,
              opacity: 1 - out,
              zIndex: i % 2 ? 3 : 1,
              willChange: "transform, opacity",
            }}
          >
            <img src={s.img} alt={s.name} decoding="async" className="w-full h-full object-cover rounded-full shadow-[0_30px_40px_-18px_hsl(var(--cocoa)/0.55)]" />
          </div>
        );
      })}

      <div
        className="absolute left-6 md:left-12 top-24 md:top-28 max-w-[15rem] md:max-w-xs z-10"
        style={{ opacity: seg(p, 0.35, 0.55) * (1 - out), transform: `translateY(${(1 - seg(p, 0.35, 0.55)) * 20}px)` }}
      >
        <p className="font-display font-bold text-cocoa text-xl md:text-2xl leading-tight">
          {t("hero.title1")} {t("hero.title2")} {t("hero.title3")}
        </p>
        <p className="font-body text-cocoa/70 text-sm mt-2">{t("hero.sub")}</p>
      </div>

      <div
        className="absolute bottom-8 inset-x-0 flex justify-center z-10"
        style={{ opacity: seg(p, 0.45, 0.6) * (1 - out) }}
      >
        <a
          href="#request"
          className="px-7 py-3 rounded-full bg-cocoa text-cream text-[11px] uppercase tracking-[0.25em] hover:bg-terracotta transition-colors"
        >
          {t("hero.cta")}
        </a>
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 3 · flavour scenes                                                  */
/* ------------------------------------------------------------------ */

type Particle = "chunk" | "peach" | "walnut" | "bean" | "ring" | "moon";
type Flavour = { word: string; id: string; bg: string; ink: string; particle: Particle; card: string };

export const FLAVOURS: Flavour[] = [
  { word: "Cacao", id: "truffle-roll", bg: "#efe7e1", ink: "#4a2a1c", particle: "chunk", card: "#ffffff" },
  { word: "Pesca", id: "peaches", bg: "#f8dccb", ink: "#e0663f", particle: "peach", card: "#ffffff" },
  { word: "Lampone", id: "donuts", bg: "#f6d3db", ink: "#d61f4a", particle: "ring", card: "#ffffff" },
  { word: "Noce", id: "walnuts", bg: "#ece1cf", ink: "#7a5232", particle: "walnut", card: "#ffffff" },
  { word: "Luna", id: "crescents", bg: "#f3ecd9", ink: "#b8862f", particle: "moon", card: "#ffffff" },
  { word: "Caffè", id: "coffee-beans", bg: "#2a1a13", ink: "#e8d5bd", particle: "bean", card: "#f6efe6" },
];

const PARTICLE_COUNT =
  typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches ? 8 : 12;

const rand = (seed: number) => {
  const x = Math.sin(seed * 999.7) * 10000;
  return x - Math.floor(x);
};

const ParticleShape = ({ kind, size }: { kind: Particle; size: number }) => {
  const base: CSSProperties = { width: size, height: size };
  switch (kind) {
    case "chunk":
      return (
        <div
          style={{
            ...base,
            height: size * 0.8,
            borderRadius: size * 0.12,
            background: "linear-gradient(145deg,#6b3d27,#3a2015)",
            boxShadow: "inset 2px 2px 0 rgba(255,255,255,.15), 0 14px 20px -10px rgba(40,20,10,.6)",
          }}
        />
      );
    case "peach":
      return (
        <div
          style={{
            ...base,
            borderRadius: "50%",
            background: "radial-gradient(circle at 35% 30%,#ffd2a8,#f59a6b 55%,#d8573a)",
            boxShadow: "0 16px 24px -12px rgba(160,60,30,.5)",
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
    case "ring":
      return (
        <div
          style={{
            ...base,
            borderRadius: "50%",
            border: `${size * 0.26}px solid #f08aa5`,
            boxShadow: "0 14px 20px -10px rgba(200,40,80,.5), inset 0 2px 0 rgba(255,255,255,.4)",
          }}
        />
      );
    case "moon":
      return (
        <div
          style={{
            ...base,
            borderRadius: "50%",
            boxShadow: `${size * 0.22}px ${size * 0.08}px 0 0 #d9a85a`,
            transform: "rotate(-30deg)",
          }}
        />
      );
  }
};

const FlavourScene = ({
  p,
  flavour,
  sweet,
  index,
  onAdd,
}: {
  p: number;
  flavour: Flavour;
  sweet: StorySweet;
  index: number;
  onAdd: (id: string) => void;
}) => {
  const { t } = useLang();
  const [added, setAdded] = useState(false);
  const enter = easeOut(seg(p, 0, 0.3));
  const exit = seg(p, 0.82, 1);
  const wordShift = (0.5 - p) * 18;
  const tilt = (p - 0.5) * -40;
  const dark = flavour.particle === "bean";

  const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
    const r1 = rand(index * 31 + i);
    const r2 = rand(index * 17 + i * 3);
    const r3 = rand(index * 7 + i * 11);
    return {
      x: r1 * 100,
      y: r2 * 100,
      depth: 0.35 + r3 * 1.2,
      size: 18 + r3 * 46,
      rot: r1 * 360,
    };
  });

  return (
    <>
      {/* giant word */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span
          className="font-display font-black leading-none tracking-[-0.07em] whitespace-nowrap select-none"
          style={{
            color: flavour.ink,
            fontSize: flavour.word.length > 5 ? "21vw" : "27vw",
            transform: `translateX(${wordShift}vw) scale(${0.9 + enter * 0.1})`,
            opacity: enter * (1 - exit),
            willChange: "transform, opacity",
          }}
        >
          {flavour.word}
        </span>
      </div>

      {/* flying pieces */}
      {particles.map((pt, i) => (
        <div
          key={i}
          className="absolute pointer-events-none"
          style={{
            left: `${pt.x}%`,
            top: `${pt.y}%`,
            transform: `translate3d(-50%, ${(0.5 - p) * 120 * pt.depth}vh, ${(pt.depth - 0.8) * 200}px) rotate(${pt.rot + p * 260 * pt.depth}deg) rotateX(${p * 180 * pt.depth}deg)`,
            opacity: (1 - exit) * clamp(enter * 1.4),
            zIndex: pt.depth > 1 ? 6 : 1,
            willChange: "transform, opacity",
          }}
        >
          <ParticleShape kind={flavour.particle} size={pt.size * (0.6 + pt.depth * 0.5)} />
        </div>
      ))}

      {/* floating product card */}
      <div
        className="absolute left-1/2 top-1/2 z-[5]"
        style={{
          width: "min(78vw, 320px)",
          transform: `translate(-50%, -50%) translateY(${(1 - enter) * 40 + (0.5 - p) * 10 + exit * -40}vh) rotateY(${tilt}deg) rotateX(${8 - p * 10}deg) rotateZ(${(p - 0.5) * 6}deg)`,
          opacity: 1 - exit,
          transformStyle: "preserve-3d",
          willChange: "transform, opacity",
        }}
      >
        <div
          className="rounded-[1.4rem] p-2.5 shadow-[0_40px_70px_-25px_rgba(30,15,10,.55)]"
          style={{ background: flavour.card }}
        >
          <div className="relative overflow-hidden rounded-[1.05rem] aspect-[4/3]">
            <img src={sweet.img} alt={sweet.name} loading="lazy" className="w-full h-full object-cover" />
            <span className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-white/85 text-[10px] uppercase tracking-[0.2em] text-[#2a1a13] font-body">
              N°0{index + 1}
            </span>
          </div>
          <div className="px-2 pt-3 pb-2 text-[#2a1a13]">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display font-bold text-xl leading-tight">{sweet.name}</h3>
              <span className="font-body text-sm tabular-nums">€{sweet.price.toFixed(2)}</span>
            </div>
            <p className="font-body text-xs text-[#2a1a13]/65 mt-1 leading-relaxed line-clamp-2">{sweet.desc}</p>
            <button
              type="button"
              onClick={() => {
                onAdd(sweet.id);
                setAdded(true);
                setTimeout(() => setAdded(false), 1400);
              }}
              className="mt-3 w-full py-2.5 rounded-full text-[11px] uppercase tracking-[0.2em] font-body transition-colors"
              style={{ background: flavour.ink === "#e8d5bd" ? "#2a1a13" : flavour.ink, color: "#fff" }}
            >
              {added ? t("story.added") : t("story.add")}
            </button>
          </div>
        </div>
      </div>

      {/* caption */}
      <div
        className="absolute left-6 md:left-12 bottom-8 z-10 font-body text-[10px] uppercase tracking-[0.3em]"
        style={{ color: dark ? "#e8d5bd" : "#2a1a13", opacity: 0.6 * (1 - exit) }}
      >
        0{index + 1} / 0{FLAVOURS.length} · {sweet.name}
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 4 · it's in the box                                                 */
/* ------------------------------------------------------------------ */

const BoxScene = ({ p, sweets, total }: { p: number; sweets: StorySweet[]; total: number }) => {
  const { t } = useLang();
  const textIn = easeOut(seg(p, 0, 0.25));
  const boxIn = easeOut(seg(p, 0.05, 0.35));
  const receipt = easeOut(seg(p, 0.45, 0.8));
  const spin = (p - 0.5) * -30;

  return (
    <div className="absolute inset-0 flex flex-col md:flex-row items-center justify-center gap-6 md:gap-20 px-6">
      <div
        className="text-center md:text-left z-10 mt-20 md:mt-0"
        style={{ opacity: textIn, transform: `translateY(${(1 - textIn) * 30}px)` }}
      >
        <h2 className="font-display font-black text-cocoa text-5xl md:text-7xl leading-[0.9] tracking-[-0.04em]">
          {t("story.boxTitle1")}
          <br />
          {t("story.boxTitle2")}
        </h2>
        <p className="font-body text-cocoa/65 text-sm mt-4 max-w-xs mx-auto md:mx-0">{t("story.boxBody")}</p>
        <a
          href="#request"
          className="inline-block mt-6 px-7 py-3 rounded-full bg-cocoa text-cream text-[11px] uppercase tracking-[0.25em] hover:bg-terracotta transition-colors"
        >
          {t("story.boxCta")}
        </a>
      </div>

      <div className="relative" style={{ width: "min(62vw, 300px)", height: "min(62vw, 300px)" }}>
        {/* receipt */}
        <div
          className="absolute z-20 bg-white text-[#2a1a13] font-body shadow-[0_30px_40px_-20px_rgba(0,0,0,.45)] px-4 py-4 w-[60%]"
          style={{
            left: "-18%",
            top: "-6%",
            transform: `translate(${(1 - receipt) * -60}vw, ${(1 - receipt) * 20}vh) rotate(${-14 + receipt * 6}deg)`,
            opacity: receipt,
          }}
        >
          <p className="font-display font-black text-lg leading-none">piacere</p>
          <div className="border-t border-dashed border-black/20 my-2" />
          {sweets.slice(0, 4).map((s) => (
            <div key={s.id} className="flex justify-between text-[9px] leading-5">
              <span className="truncate pr-2">{s.name} ×10</span>
              <span className="tabular-nums">€{(s.price * 10).toFixed(2)}</span>
            </div>
          ))}
          <div className="border-t border-dashed border-black/20 my-2" />
          <div className="flex justify-between text-[10px] font-medium">
            <span>{t("box.total")}</span>
            <span className="tabular-nums">€{total.toFixed(2)}</span>
          </div>
          <div
            className="h-6 mt-2"
            style={{ background: "repeating-linear-gradient(90deg,#2a1a13 0 2px,transparent 2px 4px,#2a1a13 4px 5px,transparent 5px 8px)" }}
          />
        </div>

        {/* 3D box */}
        <div
          className="absolute inset-0"
          style={{
            transformStyle: "preserve-3d",
            transform: `translateY(${(1 - boxIn) * 50}vh) rotateX(-14deg) rotateY(${-28 + spin}deg)`,
          }}
        >
          {(
            [
              { tr: "translateZ(var(--d))", shade: 0 },
              { tr: "rotateY(90deg) translateZ(var(--d))", shade: 0.18 },
              { tr: "rotateY(180deg) translateZ(var(--d))", shade: 0.3 },
              { tr: "rotateY(-90deg) translateZ(var(--d))", shade: 0.12 },
            ] as const
          ).map((f, i) => (
            <div
              key={i}
              className="absolute inset-x-0 bottom-0 flex items-center justify-center"
              style={
                {
                  "--d": "min(31vw, 150px)",
                  height: "62%",
                  background: `linear-gradient(rgba(0,0,0,${f.shade}),rgba(0,0,0,${f.shade})), hsl(var(--cocoa))`,
                  transform: f.tr,
                  backfaceVisibility: "hidden",
                } as CSSProperties
              }
            >
              {i === 0 && (
                <span className="font-display font-black text-cream text-4xl md:text-5xl tracking-[-0.05em]">piacere</span>
              )}
            </div>
          ))}
          {/* sweets dropping in */}
          {sweets.slice(0, 5).map((s, i) => {
            const d = easeOut(seg(p, 0.25 + i * 0.07, 0.5 + i * 0.07));
            return (
              <img
                key={s.id}
                src={s.img}
                alt=""
                className="absolute rounded-full object-cover shadow-lg"
                style={{
                  width: "30%",
                  height: "30%",
                  left: `${12 + (i % 3) * 25}%`,
                  top: 0,
                  transform: `translateY(${-80 + d * 95}vh) translateZ(${(i % 2 ? 1 : -1) * 30}px) rotate(${i * 50 + d * 120}deg)`,
                  opacity: d > 0.98 ? 0 : 1,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* the whole story                                                     */
/* ------------------------------------------------------------------ */

const ScrollStory = ({ sweets, onAdd }: { sweets: StorySweet[]; onAdd: (id: string) => void }) => {
  const { t } = useLang();
  const byId = Object.fromEntries(sweets.map((s) => [s.id, s]));
  const receiptTotal = sweets.slice(0, 4).reduce((sum, s) => sum + s.price * 10, 0);

  return (
    <div className="relative">
      <Scene height="190vh" bg="hsl(var(--cream))">
        {(p) => (
          <>
            <Tag p={p} />
            <p
              className="absolute bottom-8 inset-x-0 text-center font-body text-[10px] uppercase tracking-[0.35em] text-cocoa/60"
              style={{ opacity: 1 - seg(p, 0, 0.2) }}
            >
              {t("story.scroll")} ↓
            </p>
          </>
        )}
      </Scene>

      <Scene height="260vh" bg="hsl(var(--cream))" id="story">
        {(p) => <WordScene p={p} sweets={sweets} />}
      </Scene>

      <div id="menu">
        {FLAVOURS.map((f, i) =>
          byId[f.id] ? (
            <Scene key={f.id} height="200vh" bg={f.bg}>
              {(p) => <FlavourScene p={p} flavour={f} sweet={byId[f.id]} index={i} onAdd={onAdd} />}
            </Scene>
          ) : null,
        )}
      </div>

      <Scene height="240vh" bg="#eaf0ea">
        {(p) => <BoxScene p={p} sweets={sweets} total={receiptTotal} />}
      </Scene>
    </div>
  );
};

export const EndTag = () => (
  <Scene height="150vh" bg="hsl(var(--cream))">
    {(p) => <Tag p={1 - p} small />}
  </Scene>
);

export default ScrollStory;
