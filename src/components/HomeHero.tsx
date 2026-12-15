import { ArrowDown } from "lucide-react";
import { Link } from "react-router-dom";
import { useLang } from "@/i18n/LanguageContext";
import logoPink from "@/assets/logo-pink.webp";
import logoWhite from "@/assets/logo-white.webp";

const Btn = ({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) => (
  <a
    href={href}
    className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-[11px] uppercase tracking-[0.22em] font-body transition-transform active:scale-95 ${className}`}
  >
    {children}
  </a>
);

/* ---------------------------------------------------------------- */
/* Home: candy pink, big wordmark, the pink tag, sweets floating      */
/* ---------------------------------------------------------------- */
const CandyHero = () => {
  const { t } = useLang();
  return (
    <section className="relative h-[100svh] min-h-[620px] overflow-hidden" style={{ background: "radial-gradient(120% 80% at 70% 10%, #fde3ec 0%, #f7c3d4 45%, #f2a7c0 100%)" }}>
      {/* hanging tag */}
      <div className="absolute right-[10%] md:right-[16%] top-0 hero-sway" style={{ transformOrigin: "50% 0" }}>
        <div className="mx-auto w-px h-[58px] md:h-[22vh] bg-[#c2185b]/40" />
        <div className="w-[64px] h-[118px] md:w-[86px] md:h-[158px] rounded-md flex flex-col items-center shadow-[0_24px_40px_-18px_rgba(150,30,70,.6)]" style={{ background: "linear-gradient(160deg,#f27aa3,#ec5f8f 55%,#d9467a)" }}>
          <div className="mt-2 w-2.5 h-2.5 rounded-full bg-white/35" />
          <div className="relative flex-1 w-full">
            <img src={logoWhite} alt="" draggable={false} className="absolute left-1/2 top-1/2 max-w-none h-auto w-[96px] md:w-[132px] select-none" style={{ transform: "translate(-50%,-50%) rotate(-90deg)" }} />
          </div>
        </div>
      </div>

      <div className="relative z-10 h-full flex flex-col justify-center px-6 md:px-16 md:max-w-[70vw]">
        <p className="font-body text-[10px] md:text-xs uppercase tracking-[0.35em] text-[#c2185b] max-w-[64vw] md:max-w-none">{t("hero.tag")}</p>
        <h1 className="mt-3 md:mt-4 -ml-2 md:-ml-3">
          <img src={logoPink} alt="Piacere Sweets" className="w-[82vw] max-w-[460px] md:w-[40vw] md:max-w-[620px] h-auto" fetchPriority="high" />
        </h1>
        <p className="font-display font-bold text-[#5a1430] text-2xl md:text-4xl leading-tight mt-3 md:mt-4 max-w-md md:max-w-2xl">
          {t("hero.title1")} {t("hero.title2")} <span className="italic font-medium">{t("hero.title3")}</span>
        </p>
        <div className="flex flex-wrap gap-3 mt-6">
          <Btn href="#request" className="bg-[#5a1430] text-white">{t("hero.cta")}</Btn>
          <Btn href="#menu" className="bg-white/60 text-[#5a1430] border border-[#5a1430]/15">
            {t("nav.menu")} <ArrowDown className="w-3.5 h-3.5" />
          </Btn>
          <Link
            to="/game"
            className="inline-flex items-center gap-2 pl-2 pr-5 py-1.5 rounded-full text-[11px] uppercase tracking-[0.22em] font-body font-semibold text-white shadow-[0_10px_24px_-10px_rgba(194,24,91,.8)] transition-transform active:scale-95"
            style={{ background: "linear-gradient(135deg,#f27aa3,#ec5f8f 55%,#d9467a)" }}
          >
            <span className="w-8 h-8 rounded-full bg-white/25 flex items-center justify-center text-lg hero-donut">🍩</span>
            {t("game.heroBtn")}
          </Link>
        </div>
      </div>

      <p className="absolute inset-x-0 bottom-[calc(2rem+100vh-100dvh)] text-center font-body text-[10px] uppercase tracking-[0.35em] text-[#5a1430]/60 hero-bob">
        {t("story.scroll")} ↓
      </p>
    </section>
  );
};

export default CandyHero;
