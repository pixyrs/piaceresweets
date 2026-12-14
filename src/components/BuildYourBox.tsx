import { CSSProperties, useRef, useState } from "react";
import { useLang } from "@/i18n/LanguageContext";

type Sweet = { id: string; img: string; name: string; price: number };

type Props = {
  sweets: Sweet[];
  /** Called with quantities (pieces) per sweet id when the visitor sends the box to the order form. */
  onSend: (quantities: Record<string, number>) => void;
};

const SLOTS = 12; // 3 x 4 paper cups in the box
const PER_SLOT = 10; // each cup = a set of 10 pieces (matches the minimum order per sweet)

type Filled = { key: number; id: string; dx: number; dy: number };

const fmt = (n: number) => `€${n.toFixed(2)}`;

const BuildYourBox = ({ sweets, onSend }: Props) => {
  const { t } = useLang();
  const [slots, setSlots] = useState<(Filled | null)[]>(() => Array(SLOTS).fill(null));
  const [shake, setShake] = useState(false);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const keyRef = useRef(0);

  const byId = Object.fromEntries(sweets.map((s) => [s.id, s]));

  const add = (id: string, from: HTMLElement) => {
    const idx = slots.findIndex((s) => s === null);
    if (idx === -1) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      return;
    }
    const target = slotRefs.current[idx];
    let dx = 0;
    let dy = 0;
    if (target) {
      const a = from.getBoundingClientRect();
      const b = target.getBoundingClientRect();
      dx = a.left + a.width / 2 - (b.left + b.width / 2);
      dy = a.top + a.height / 2 - (b.top + b.height / 2);
    }
    keyRef.current += 1;
    const next = [...slots];
    next[idx] = { key: keyRef.current, id, dx, dy };
    setSlots(next);
  };

  const removeAt = (i: number) => {
    const next = [...slots];
    next[i] = null;
    setSlots(next);
  };

  const removeOne = (id: string) => {
    for (let i = SLOTS - 1; i >= 0; i--) {
      if (slots[i]?.id === id) return removeAt(i);
    }
  };

  const clear = () => setSlots(Array(SLOTS).fill(null));

  const counts: Record<string, number> = {};
  slots.forEach((s) => {
    if (s) counts[s.id] = (counts[s.id] || 0) + PER_SLOT;
  });
  const lines = sweets.filter((s) => counts[s.id]);
  const total = lines.reduce((sum, s) => sum + counts[s.id] * s.price, 0);
  const filledCount = slots.filter(Boolean).length;

  return (
    <section id="box" className="relative py-28 md:py-36 px-4 md:px-12 bg-cream-deep overflow-hidden">
      <div className="pointer-events-none absolute -bottom-40 -left-40 w-[36rem] h-[36rem] rounded-full bg-rose/30 blur-[120px]" />

      <div className="relative max-w-6xl mx-auto">
        <div className="text-center mb-14 reveal">
          <p className="text-xs uppercase tracking-[0.4em] text-terracotta mb-4">{t("box.kicker")}</p>
          <h2 className="font-display text-4xl md:text-6xl text-cocoa text-balance">
            {t("box.title1")} <span className="italic text-terracotta">{t("box.title2")}</span>
          </h2>
          <p className="font-display italic text-cocoa/65 text-lg mt-5 max-w-xl mx-auto">{t("box.sub")}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* TRAYS */}
          <div className="lg:col-span-4 order-2 lg:order-1 bg-cream rounded-[2rem] border border-cocoa/10 shadow-soft p-5 md:p-6">
            <p className="text-[10px] uppercase tracking-[0.3em] text-cocoa/60 mb-1">{t("box.pick")}</p>
            <p className="font-display italic text-cocoa/50 text-sm mb-5">{t("box.each")}</p>
            <div className="grid grid-cols-3 lg:grid-cols-2 gap-3 md:gap-4">
              {sweets.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={(e) => add(s.id, e.currentTarget.querySelector("img") as HTMLElement)}
                  className="group flex flex-col items-center gap-2 p-2 md:p-3 rounded-2xl bg-cream-deep/70 border border-cocoa/10 hover:border-terracotta active:scale-95 transition-all duration-200"
                  aria-label={`${t("box.add")} ${s.name}`}
                >
                  <div className="relative w-full aspect-square overflow-hidden rounded-full shadow-soft ring-2 ring-cream bg-cocoa/5">
                    <img
                      src={s.img}
                      alt=""
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    {counts[s.id] ? (
                      <span className="absolute top-1 right-1 min-w-[1.5rem] h-6 px-1.5 flex items-center justify-center rounded-full bg-cocoa text-cream text-[10px] font-body tabular-nums">
                        {counts[s.id]}
                      </span>
                    ) : null}
                  </div>
                  <span className="font-display text-sm md:text-base text-cocoa leading-tight text-center">{s.name}</span>
                  <span className="text-[10px] tracking-[0.2em] text-terracotta font-body">{fmt(s.price)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* THE BOX */}
          <div className="lg:col-span-5 order-1 lg:order-2 flex flex-col items-center">
            <div
              className={`relative w-full max-w-md p-4 md:p-5 rounded-[2rem] shadow-elegant transition-transform ${shake ? "box-shake" : ""}`}
              style={{
                background: "linear-gradient(145deg, hsl(var(--cream)) 0%, hsl(var(--cream-deep)) 100%)",
                border: "1px solid hsl(var(--cocoa) / 0.12)",
              }}
            >
              {/* lid label */}
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-5 py-1.5 rounded-full bg-cocoa text-cream font-display italic text-lg tracking-wide shadow-soft z-10">
                piacere
              </div>
              {/* ribbon */}
              <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-3 bg-rose/50" />

              <div className="relative grid grid-cols-3 gap-3 md:gap-4 pt-4">
                {slots.map((s, i) => {
                  const sweet = s ? byId[s.id] : null;
                  return (
                    <div
                      key={i}
                      ref={(el) => {
                        slotRefs.current[i] = el;
                      }}
                      className="relative aspect-square rounded-full flex items-center justify-center"
                      style={{
                        background:
                          "repeating-conic-gradient(hsl(var(--cocoa) / 0.08) 0deg 10deg, hsl(var(--cocoa) / 0.03) 10deg 20deg)",
                        boxShadow: "inset 0 3px 8px hsl(var(--cocoa) / 0.18)",
                      }}
                    >
                      {s && sweet ? (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() => removeAt(i)}
                          className="piece-land absolute inset-[10%] rounded-full overflow-hidden shadow-soft ring-2 ring-cream"
                          style={{ "--dx": `${s.dx}px`, "--dy": `${s.dy}px` } as CSSProperties}
                          aria-label={`${t("box.remove")} ${sweet.name}`}
                        >
                          <img src={sweet.img} alt="" className="w-full h-full object-cover" />
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="mt-5 text-[10px] uppercase tracking-[0.3em] text-cocoa/50 text-center">
              {filledCount === 0 ? t("box.hint") : `${filledCount * PER_SLOT} ${t("box.pcs")} · ${t("box.tapRemove")}`}
            </p>
          </div>

          {/* RECEIPT */}
          <div className="lg:col-span-3 order-3 w-full max-w-sm mx-auto lg:max-w-none">
            <div
              className="relative bg-cream text-cocoa px-6 pt-7 pb-8 shadow-soft font-body rounded-t-2xl"
              style={{
                maskImage:
                  "linear-gradient(#000 0 0) top / 100% calc(100% - 10px) no-repeat, radial-gradient(circle at 6px 100%, transparent 5px, #000 5.5px) bottom / 12px 10px repeat-x",
                WebkitMaskImage:
                  "linear-gradient(#000 0 0) top / 100% calc(100% - 10px) no-repeat, radial-gradient(circle at 6px 100%, transparent 5px, #000 5.5px) bottom / 12px 10px repeat-x",
              }}
            >
              <p className="font-display text-2xl text-center">piacere</p>
              <p className="text-[9px] uppercase tracking-[0.3em] text-center text-cocoa/50 mt-1">{t("box.receipt")}</p>
              <div className="border-t border-dashed border-cocoa/25 my-4" />

              {lines.length === 0 ? (
                <p className="text-sm italic text-cocoa/40 text-center py-6">{t("box.empty")}</p>
              ) : (
                <ul className="space-y-2.5 text-sm">
                  {lines.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => removeOne(s.id)}
                        className="w-5 h-5 shrink-0 flex items-center justify-center border border-cocoa/20 text-cocoa/60 hover:bg-cocoa hover:text-cream transition-colors text-xs leading-none"
                        aria-label={`${t("box.remove")} ${s.name}`}
                      >
                        −
                      </button>
                      <span className="flex-1 truncate">{s.name}</span>
                      <span className="tabular-nums text-cocoa/60">×{counts[s.id]}</span>
                      <span className="tabular-nums w-14 text-right">{fmt(counts[s.id] * s.price)}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="border-t border-dashed border-cocoa/25 my-4" />
              <div className="flex justify-between items-baseline">
                <span className="text-[10px] uppercase tracking-[0.3em]">{t("box.total")}</span>
                <span className="font-display text-2xl tabular-nums">{fmt(total)}</span>
              </div>

              {/* barcode */}
              <div
                className="h-10 mt-6 opacity-70"
                style={{
                  background:
                    "repeating-linear-gradient(90deg, hsl(var(--cocoa)) 0 2px, transparent 2px 4px, hsl(var(--cocoa)) 4px 5px, transparent 5px 8px, hsl(var(--cocoa)) 8px 11px, transparent 11px 12px)",
                }}
              />
              <p className="text-[9px] text-center tracking-[0.3em] text-cocoa/40 mt-2">{t("box.thanks")}</p>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                disabled={lines.length === 0}
                onClick={() => onSend(counts)}
                className="w-full px-8 py-4 rounded-full bg-cocoa text-cream text-xs uppercase tracking-[0.3em] hover:bg-terracotta transition-colors duration-500 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {t("box.send")}
              </button>
              {lines.length > 0 && (
                <button
                  type="button"
                  onClick={clear}
                  className="text-[10px] uppercase tracking-[0.3em] text-cocoa/50 hover:text-terracotta transition-colors"
                >
                  {t("box.clear")}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BuildYourBox;
