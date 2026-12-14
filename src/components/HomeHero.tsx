import { useEffect } from "react";
import { ArrowDown, Instagram } from "lucide-react";
import { useLang } from "@/i18n/LanguageContext";
import avatar from "@/assets/piacere-avatar.webp";
import cutDonuts from "@/assets/cutouts/donuts.webp";
import cutTruffle from "@/assets/cutouts/truffle-roll.webp";
import cutCrescents from "@/assets/cutouts/crescents.webp";
import cutPeaches from "@/assets/cutouts/peaches.webp";
import cutWalnuts from "@/assets/cutouts/walnuts.webp";
import cutBeans from "@/assets/cutouts/coffee-beans.webp";
import p2 from "@/assets/pastry-2.webp";
import p4 from "@/assets/pastry-4.webp";
import p5 from "@/assets/walnuts.webp";
import p6 from "@/assets/coffee-beans.webp";

export type HeroVariant = "a" | "b" | "c";

const Btn = ({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) => (
  <a
    href={href}
    className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-[11px] uppercase tracking-[0.22em] font-body transition-transform active:scale-95 ${className}`}
  >
    {children}
  </a>
);

/* ---------------------------------------------------------------- */
/* A · Candy pink: big wordmark, the pink tag, sweets floating       */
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
        <div className="mx-auto w-px h-[7vh] md:h-[22vh] bg-[#c2185b]/40" />
        <div className="w-[64px] h-[118px] md:w-[86px] md:h-[158px] rounded-md flex flex-col items-center shadow-[0_24px_40px_-18px_rgba(150,30,70,.6)]" style={{ background: "linear-gradient(160deg,#f27aa3,#ec5f8f 55%,#d9467a)" }}>
          <div className="mt-2 w-2.5 h-2.5 rounded-full bg-white/35" />
          <div className="flex-1 flex items-center justify-center font-display font-black text-[#fff6f8] text-2xl md:text-3xl" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>
            piacere
          </div>
        </div>
      </div>

      <div className="relative z-10 h-full flex flex-col justify-center px-6 md:px-16 pb-[22vh] md:pb-0 md:max-w-[56vw]">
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

/* ---------------------------------------------------------------- */
/* B · Editorial: serif headline + Instagram photo collage           */
/* ---------------------------------------------------------------- */
const EditorialHero = () => {
  const { t } = useLang();
  useEffect(() => {
    const id = "fraunces-font";
    if (document.getElementById(id)) return;
    const l = document.createElement("link");
    l.id = id;
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,700;1,9..144,500&display=swap";
    document.head.appendChild(l);
  }, []);
  const serif = { fontFamily: "'Fraunces', Georgia, serif" };
  const tiles = [
    { src: p2, cls: "left-[2%] top-[4%] w-[46%] -rotate-3" },
    { src: p4, cls: "right-[2%] top-[0%] w-[44%] rotate-2" },
    { src: p6, cls: "left-[8%] top-[48%] w-[42%] rotate-2" },
    { src: p5, cls: "right-[6%] top-[44%] w-[46%] -rotate-2" },
  ];
  return (
    <section className="relative min-h-[100svh] bg-[#f6f0e8] overflow-hidden">
      <div className="h-full min-h-[100svh] grid md:grid-cols-2 items-center gap-8 px-6 md:px-16 pt-24 pb-10 md:py-0">
        <div>
          <p className="font-body text-[10px] md:text-xs uppercase tracking-[0.35em] text-[#b0476b]">{t("hero.tag")}</p>
          <h1 className="text-[#2a1a13] text-[3.1rem] md:text-[5.6rem] leading-[0.95] tracking-[-0.02em] mt-3" style={serif}>
            {t("hero.title1")} <em className="text-[#c2185b]">{t("hero.title2")}</em>
            <br />
            {t("hero.title3")}
          </h1>
          <p className="font-body text-[#2a1a13]/70 text-sm md:text-base mt-4 max-w-sm">{t("hero.sub")}</p>
          <div className="flex flex-wrap items-center gap-3 mt-6">
            <Btn href="#request" className="bg-[#2a1a13] text-white">{t("hero.cta")}</Btn>
            <a href="https://www.instagram.com/piaceresweets" target="_blank" rel="noreferrer" className="flex items-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full bg-white shadow-sm">
              <img src={avatar} alt="" className="w-8 h-8 rounded-full" />
              <span className="font-body text-xs font-semibold text-[#2a1a13]">@piaceresweets</span>
              <Instagram className="w-4 h-4 text-[#c2185b]" />
            </a>
          </div>
        </div>
        <div className="relative w-full aspect-[1/1.05] max-w-[520px] mx-auto">
          {tiles.map((tl, i) => (
            <div key={i} className={`absolute ${tl.cls} bg-white p-1.5 pb-6 md:p-2 md:pb-8 rounded-xl shadow-[0_25px_40px_-22px_rgba(42,26,19,.55)]`}>
              <img src={tl.src} alt="" className="w-full aspect-[4/5] object-cover rounded-lg" />
            </div>
          ))}
          <img src={cutPeaches} alt="" className="absolute left-[38%] top-[34%] w-[26%] hero-float drop-shadow-xl" />
        </div>
      </div>
    </section>
  );
};

/* ---------------------------------------------------------------- */
/* C · Chocolate luxe: dark, spotlit sweet, prices ticker            */
/* ---------------------------------------------------------------- */
const LuxeHero = ({ prices }: { prices: { name: string; price: number }[] }) => {
  const { t } = useLang();
  const ring = [cutPeaches, cutDonuts, cutWalnuts, cutBeans, cutCrescents];
  const ticker = [...prices, ...prices];
  return (
    <section className="relative h-[100svh] min-h-[640px] overflow-hidden text-[#f3e6d6]" style={{ background: "radial-gradient(70% 55% at 50% 42%, #4a2b1d 0%, #24150f 55%, #150c08 100%)" }}>
      <div className="absolute inset-x-0 top-[17%] md:top-[14%] text-center px-6">
        <p className="font-body text-[10px] md:text-xs uppercase tracking-[0.45em] text-[#e9a9bf]">{t("hero.tag")}</p>
        <h1 className="font-display font-black tracking-[-0.05em] leading-none text-[18vw] md:text-[9vw] mt-2 text-[#f3e6d6]">piacere</h1>
      </div>

      {/* spotlit centre sweet with small sweets orbiting */}
      <div className="absolute left-1/2 top-[56%] md:top-[52%] -translate-x-1/2 -translate-y-1/2 w-[62vw] h-[62vw] md:w-[22vw] md:h-[22vw] max-w-[420px] max-h-[420px]">
        <div className="absolute inset-[8%] rounded-full" style={{ background: "radial-gradient(circle, rgba(233,169,191,.28), transparent 65%)" }} />
        <div className="absolute inset-0 hero-orbit">
          {ring.map((src, i) => (
            <img
              key={i}
              src={src}
              alt=""
              className="absolute w-[22%] hero-counter"
              style={{ left: `${50 + 46 * Math.cos((i / ring.length) * Math.PI * 2) - 11}%`, top: `${50 + 46 * Math.sin((i / ring.length) * Math.PI * 2) - 11}%` }}
            />
          ))}
        </div>
        <img src={cutTruffle} alt="" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[46%] hero-float drop-shadow-[0_30px_30px_rgba(0,0,0,.6)]" />
      </div>

      <div className="absolute inset-x-0 bottom-[calc(5.5rem+100vh-100dvh)] md:bottom-20 flex flex-col items-center gap-4 px-6 text-center">
        <p className="font-body text-sm text-[#f3e6d6]/70 max-w-xs">{t("hero.sub")}</p>
        <Btn href="#request" className="bg-[#e9a9bf] text-[#24150f] font-semibold">{t("hero.cta")}</Btn>
      </div>

      {/* prices ticker */}
      <div className="absolute inset-x-0 bottom-[calc(1.25rem+100vh-100dvh)] overflow-hidden border-y border-[#f3e6d6]/10 py-2.5">
        <div className="hero-ticker flex w-max gap-10 font-body text-[11px] uppercase tracking-[0.25em] text-[#f3e6d6]/70">
          {ticker.map((p, i) => (
            <span key={i} className="whitespace-nowrap">
              {p.name} <span className="text-[#e9a9bf]">€{p.price.toFixed(2)}</span> <span className="opacity-40 ml-8">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};

const HomeHero = ({ variant, prices }: { variant: HeroVariant; prices: { name: string; price: number }[] }) =>
  variant === "a" ? <CandyHero /> : variant === "b" ? <EditorialHero /> : <LuxeHero prices={prices} />;

export default HomeHero;
