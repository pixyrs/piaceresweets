import { ArrowDown } from "lucide-react";
import { useLang } from "@/i18n/LanguageContext";
import cutDonuts from "@/assets/cutouts/donuts.webp";
import cutTruffle from "@/assets/cutouts/truffle-roll.webp";
import cutPeaches from "@/assets/cutouts/peaches.webp";
import cutWalnuts from "@/assets/cutouts/walnuts.webp";
import cutBeans from "@/assets/cutouts/coffee-beans.webp";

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
  const floats = [
    { src: cutPeaches, cls: "left-[6%] top-[72%] w-[28vw] md:left-[56%] md:top-[56%] md:w-[13vw]", d: "0s" },
    { src: cutDonuts, cls: "right-[5%] top-[69%] w-[31vw] md:right-[6%] md:top-[50%] md:w-[15vw]", d: "-1.2s" },
    { src: cutTruffle, cls: "left-[40%] top-[80%] w-[20vw] md:left-[72%] md:top-[72%] md:w-[9vw]", d: "-2.1s" },
    { src: cutBeans, cls: "hidden md:block md:left-[60%] md:top-[28%] md:w-[6vw]", d: "-0.6s" },
    { src: cutWalnuts, cls: "hidden md:block md:left-[84%] md:top-[30%] md:w-[7vw]", d: "-1.7s" },
  ];
  return (
    <section className="relative h-[100svh] min-h-[620px] overflow-hidden" style={{ background: "radial-gradient(120% 80% at 70% 10%, #fde3ec 0%, #f7c3d4 45%, #f2a7c0 100%)" }}>
      {/* hanging tag */}
      <div className="absolute right-[10%] md:right-[16%] top-0 hero-sway" style={{ transformOrigin: "50% 0" }}>
        <div className="mx-auto w-px h-[58px] md:h-[22vh] bg-[#c2185b]/40" />
        <div className="w-[64px] h-[118px] md:w-[86px] md:h-[158px] rounded-md flex flex-col items-center shadow-[0_24px_40px_-18px_rgba(150,30,70,.6)]" style={{ background: "linear-gradient(160deg,#f27aa3,#ec5f8f 55%,#d9467a)" }}>
          <div className="mt-2 w-2.5 h-2.5 rounded-full bg-white/35" />
          <div className="flex-1 flex items-center justify-center font-display font-black text-[#fff6f8] text-2xl md:text-3xl" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>
            piacere
          </div>
        </div>
      </div>

      <div className="relative z-10 h-full flex flex-col justify-center px-6 md:px-16 pb-[10vh] md:pb-0 md:max-w-[56vw]">
        <p className="font-body text-[10px] md:text-xs uppercase tracking-[0.35em] text-[#c2185b]">{t("hero.tag")}</p>
        <h1 className="font-display font-black text-[#c2185b] leading-[0.82] tracking-[-0.06em] text-[27vw] md:text-[12vw] -ml-1 md:-ml-2 mt-2">
          piacere
        </h1>
        <p className="font-display font-bold text-[#5a1430] text-2xl md:text-4xl leading-tight mt-3 md:mt-4 max-w-md">
          {t("hero.title1")} {t("hero.title2")} <span className="italic font-medium">{t("hero.title3")}</span>
        </p>
        <div className="flex flex-wrap gap-3 mt-6">
          <Btn href="#request" className="bg-[#5a1430] text-white">{t("hero.cta")}</Btn>
          <Btn href="#menu" className="bg-white/60 text-[#5a1430] border border-[#5a1430]/15">
            {t("nav.menu")} <ArrowDown className="w-3.5 h-3.5" />
          </Btn>
        </div>
      </div>

      {floats.map((f, i) => (
        <img key={i} src={f.src} alt="" className={`absolute ${f.cls} hero-float pointer-events-none`} style={{ animationDelay: f.d }} />
      ))}
    </section>
  );
};

export default CandyHero;
