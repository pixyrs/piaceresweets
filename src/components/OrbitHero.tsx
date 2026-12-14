import { PointerEvent as RPointerEvent, useEffect, useRef, useState } from "react";
import { useLang } from "@/i18n/LanguageContext";

type Sweet = { id: string; img: string; name: string; price: number };

const OrbitHero = ({ sweets }: { sweets: Sweet[] }) => {
  const { t } = useLang();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const state = useRef({ angle: 0, vel: 0.25, dragging: false, lastX: 0, moved: 0 });
  const [picked, setPicked] = useState<Sweet | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const n = sweets.length;
    const tick = () => {
      const s = state.current;
      if (!s.dragging) {
        s.angle += reduce ? 0 : s.vel;
        s.vel += (0.25 - s.vel) * 0.02;
      }
      const stage = stageRef.current;
      const w = stage ? stage.clientWidth : 400;
      const h = stage ? stage.clientHeight : 700;
      const rx = Math.min(w * 0.4, 440);
      const ry = Math.min(h * 0.27, 250);
      const size = Math.max(84, Math.min(w * 0.19, 170));
      itemRefs.current.forEach((el, i) => {
        if (!el) return;
        const a = ((s.angle + (i * 360) / n) * Math.PI) / 180;
        const x = Math.sin(a) * rx;
        const z = Math.cos(a) * rx;
        const y = -Math.cos(a) * ry - h * 0.03 + (i % 2 ? 10 : -10);
        const scale = 0.72 + ((z / rx + 1) / 2) * 0.45;
        el.style.width = `${size}px`;
        el.style.height = `${size}px`;
        el.style.marginLeft = `${-size / 2}px`;
        el.style.marginTop = `${-size / 2}px`;
        el.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${Math.sin(a) * 25}deg) scale(${scale})`;
        el.style.zIndex = z > 0 ? "30" : "5";
        el.style.opacity = z > 0 ? "1" : "0.6";
        el.style.filter = z > 0 ? "none" : "blur(1px) saturate(0.8)";
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sweets.length]);

  const onDown = (e: RPointerEvent) => {
    const s = state.current;
    s.dragging = true;
    s.lastX = e.clientX;
    s.moved = 0;
  };
  const onMove = (e: RPointerEvent) => {
    const s = state.current;
    if (!s.dragging) return;
    const dx = e.clientX - s.lastX;
    s.vel = dx * 0.35;
    s.angle += s.vel;
    s.moved += Math.abs(dx);
    s.lastX = e.clientX;
  };
  const onUp = () => {
    state.current.dragging = false;
  };

  return (
    <section
      className="relative min-h-[100svh] w-full overflow-hidden bg-cream-deep"
      style={{ touchAction: "pan-y" }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerLeave={onUp}
      onPointerCancel={onUp}
    >
      {/* soft candy blobs */}
      <div className="pointer-events-none absolute -top-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-rose/60 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 w-[32rem] h-[32rem] rounded-full bg-terracotta/25 blur-[120px]" />

      <div ref={stageRef} className="absolute inset-0" style={{ perspective: "1000px" }}>
        <div className="absolute left-1/2 top-1/2" style={{ transformStyle: "preserve-3d" }}>
          {sweets.map((s, i) => (
            <button
              key={s.id}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              onClick={() => {
                if (state.current.moved < 8) setPicked(s);
              }}
              className="absolute rounded-full overflow-hidden ring-4 ring-cream shadow-[0_24px_40px_-12px_hsl(var(--cocoa)/0.45)] will-change-transform"
              aria-label={s.name}
            >
              <img src={s.img} alt="" draggable={false} className="w-full h-full object-cover pointer-events-none select-none" />
            </button>
          ))}
        </div>
      </div>

      <div className="pointer-events-none relative z-20 min-h-[100svh] flex flex-col items-center justify-center text-center px-6">
        <p className="fade-in text-cocoa/70 text-[10px] md:text-xs uppercase tracking-[0.4em] mb-6">{t("hero.tag")}</p>
        <h1 className="fade-up font-display text-cocoa text-6xl md:text-8xl lg:text-[8.5rem] leading-[0.9] text-balance max-w-4xl drop-shadow-[0_2px_20px_hsl(var(--cream))]">
          {t("hero.title1")}
          <br />
          <span className="italic text-terracotta">{t("hero.title2")}</span>
          <br />
          {t("hero.title3")}
        </h1>
      </div>

      <div className="absolute bottom-8 inset-x-0 z-30 flex flex-col items-center gap-4 px-6">
        <p className="font-display italic text-2xl text-cocoa h-8 transition-opacity">
          {picked ? `${picked.name} · €${picked.price.toFixed(2)}` : ""}
        </p>
        <a
          href="#request"
          className="pointer-events-auto px-9 py-4 rounded-full bg-cocoa text-cream text-xs uppercase tracking-[0.3em] hover:bg-terracotta transition-colors duration-500 shadow-elegant"
        >
          {t("hero.cta")}
        </a>
        <p className="text-[10px] uppercase tracking-[0.3em] text-cocoa/55">{t("hero.swipe")}</p>
      </div>
    </section>
  );
};

export default OrbitHero;
