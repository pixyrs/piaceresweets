import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Flame, Trophy } from "lucide-react";
import { FlapGame, type Phase, type Result } from "@/game/flap";
import { claimPrize, type Prize } from "@/game/prize";
import { LanguageSwitcher, useLang } from "@/i18n/LanguageContext";

const BEST_KEY = "piacere-flap-best";

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};

const Game = () => {
  const { t } = useLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<FlapGame | null>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [result, setResult] = useState<Result | null>(null);
  const [prize, setPrize] = useState<Prize | null>(null);
  const [best, setBest] = useState(readBest);
  const [newBest, setNewBest] = useState(false);
  const overAt = useRef(0);

  useEffect(() => {
    document.title = "Piacere Flap · piacere sweets";
    const canvas = canvasRef.current!;
    const game = new FlapGame(canvas, {
      onPhase: (p, r) => {
        setPhase(p);
        if (r) {
          overAt.current = performance.now();
          setResult(r);
          if (r.won) setPrize(claimPrize());
          const prev = readBest();
          if (r.score > prev) {
            try {
              localStorage.setItem(BEST_KEY, String(r.score));
            } catch {
              /* private mode */
            }
            setBest(r.score);
            setNewBest(true);
          } else setNewBest(false);
        }
      },
      text: { score: t("game.score"), level: t("game.level"), faster: t("game.faster"), tap: t("game.tap") },
    });
    gameRef.current = game;
    if (import.meta.env.DEV) (window as unknown as { __flap: FlapGame }).__flap = game;
    const onResize = () => game.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      game.destroy();
    };
  }, [t]);

  const restart = useCallback(() => {
    setResult(null);
    gameRef.current?.reset();
  }, []);

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.code !== "ArrowUp" && e.code !== "Enter") return;
      e.preventDefault();
      const g = gameRef.current;
      if (!g) return;
      if (g.phase === "over" || g.phase === "won") {
        if (result && performance.now() - overAt.current > 500) restart();
      } else g.flap();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [restart, result]);

  const ended = (phase === "over" || phase === "won") && result;

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#f6b9cd] select-none" style={{ touchAction: "none" }}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        onPointerDown={(e) => {
          e.preventDefault();
          gameRef.current?.flap();
        }}
      />

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 md:p-5">
        <Link
          to="/"
          className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/70 px-3.5 py-2 text-sm font-semibold text-[#5a1430] shadow-sm backdrop-blur"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">{t("game.back")}</span>
        </Link>
        <div className="pointer-events-auto rounded-full bg-white/70 px-3 py-2 text-sm shadow-sm backdrop-blur">
          <LanguageSwitcher activeClass="text-[#c2185b] font-semibold" />
        </div>
      </div>

      {/* ready */}
      {phase === "ready" && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[16%] flex flex-col items-center px-6 text-center">
          <h1 className="font-display text-5xl font-black tracking-tight text-[#c2185b] md:text-7xl">{t("game.title")}</h1>
          <p className="mt-3 max-w-md text-base text-[#5a1430]/85 md:text-lg">{t("game.tagline")}</p>
          <div className="mt-4 flex items-center gap-3 text-sm font-semibold text-[#5a1430]/80">
            <span className="flex items-center gap-1">
              <Trophy className="h-4 w-4" /> {t("game.best")}: {best}
            </span>
            <span className="opacity-40">·</span>
            <span className="hidden sm:inline">{t("game.hint")}</span>
          </div>
        </div>
      )}

      {/* game over / win */}
      {ended && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#5a1430]/25 p-5 backdrop-blur-[2px] animate-in fade-in duration-300">
          <div className="w-full max-w-sm rounded-[28px] bg-[#fff6f8] p-6 text-center text-[#5a1430] shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="text-5xl">{result.won ? "🎁" : "🍩"}</div>
            <h2 className="mt-2 font-display text-2xl font-black md:text-3xl">{result.won ? t("game.won") : t("game.over")}</h2>

            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-[#fde3ec] px-2 py-3">
                <div className="text-2xl font-black text-[#c2185b]">{result.score}</div>
                <div className="text-[11px] uppercase tracking-wider opacity-70">{t("game.score")}</div>
              </div>
              <div className="rounded-2xl bg-[#fde3ec] px-2 py-3">
                <div className="text-2xl font-black text-[#c2185b]">{best}</div>
                <div className="text-[11px] uppercase tracking-wider opacity-70">
                  {t("game.best")}
                  {newBest && " ✨"}
                </div>
              </div>
              <div className="rounded-2xl bg-[#fde3ec] px-2 py-3">
                <div className="flex items-center justify-center gap-0.5 text-2xl font-black text-[#c2185b]">
                  <Flame className="h-5 w-5" />
                  {result.kcal}
                </div>
                <div className="text-[11px] uppercase tracking-wider opacity-70">{t("game.kcal")}</div>
              </div>
            </div>

            {result.won && prize && (
              <div className="mt-5 rounded-2xl p-4 text-white" style={{ background: "linear-gradient(135deg,#f27aa3,#ec5f8f 55%,#d9467a)" }}>
                <div className="font-display text-xl font-black">{t("game.prizeTitle")}</div>
                <p className="mt-1.5 text-sm text-white/90">{t("game.prizeBody")}</p>
                <div className="mt-3 inline-block rounded-xl bg-white/20 px-4 py-2">
                  <span className="text-[10px] uppercase tracking-wider opacity-80">{t("game.prizeCode")}</span>
                  <div className="font-mono text-lg font-bold tracking-wider">{prize.code}</div>
                </div>
              </div>
            )}

            {!result.won && (
              <div className="mt-4">
                <div className="h-2.5 overflow-hidden rounded-full bg-[#fde3ec]">
                  <div className="h-full rounded-full bg-[#ec5f8f]" style={{ width: `${Math.round(result.progress * 100)}%` }} />
                </div>
                <div className="mt-1.5 text-xs opacity-70">
                  🎁 {t("game.reached")}: {Math.round(result.progress * 100)}%
                </div>
              </div>
            )}

            <button
              onClick={restart}
              className="mt-5 w-full rounded-full bg-[#ec5f8f] py-3.5 font-semibold text-white shadow-lg shadow-[#ec5f8f]/30 transition active:scale-[0.98]"
            >
              {t("game.again")}
            </button>
            <div className="mt-3 flex gap-2">
              <Link to="/" className="flex-1 rounded-full border border-[#5a1430]/15 py-3 text-sm font-semibold">
                {t("game.back")}
              </Link>
              <Link to="/#request" className="flex-1 rounded-full bg-[#5a1430] py-3 text-sm font-semibold text-white">
                {t("game.order")}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Game;
