import { ChevronDown, Flame, Globe, Instagram, Mail, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { FormEvent, useEffect, useState } from "react";
import p1 from "@/assets/pastry-1.webp";
import p2 from "@/assets/pastry-2.webp";
import p3 from "@/assets/pastry-3.webp";
import p4 from "@/assets/pastry-4.webp";
import p5 from "@/assets/walnuts.webp";
import p6 from "@/assets/coffee-beans.webp";
import { LanguageSwitcher, useLang } from "@/i18n/LanguageContext";

import ScrollStory, { EndTag } from "@/components/ScrollStory";
import HomeHero from "@/components/HomeHero";
import logoWhite from "@/assets/logo-white.webp";
import { getPrize, prizeNote, spendPrize, type Prize } from "@/game/prize";



const Index = () => {
  const { t } = useLang();
  const items = [
    { img: p1, name: t("menu.1.name"), desc: t("menu.1.desc") },
    { img: p2, name: t("menu.2.name"), desc: t("menu.2.desc") },
    { img: p3, name: t("menu.3.name"), desc: t("menu.3.desc") },
    { img: p4, name: t("menu.4.name"), desc: t("menu.4.desc") },
    { img: p5, name: t("menu.5.name"), desc: t("menu.5.desc") },
    { img: p6, name: t("menu.6.name"), desc: t("menu.6.desc") },
  ];


  // Arriving with a #hash (e.g. from the game): jump to that section
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const go = () => document.getElementById(id)?.scrollIntoView({ behavior: "instant" as ScrollBehavior });
    requestAnimationFrame(() => requestAnimationFrame(go));
  }, []);

  // Scroll-reveal observer
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const occasions = [1, 2, 3].map((i) => ({
    title: t(`occasions.${i}.title`),
    desc: t(`occasions.${i}.desc`),
  }));
  const testimonials = [1, 2, 3].map((i) => ({
    text: t(`testimonials.${i}.text`),
    by: t(`testimonials.${i}.by`),
  }));
  const faqs = [1, 2].map((i) => ({
    q: t(`faq.${i}.q`),
    a: t(`faq.${i}.a`),
  }));
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const menuIds = ["donuts", "truffle-roll", "crescents", "peaches", "walnuts", "coffee-beans"];
  const MIN_QTY = 10;
  const prices: Record<string, number> = {
    donuts: 0.5,
    "truffle-roll": 0.6,
    crescents: 0.6,
    peaches: 0.5,
    walnuts: 0.4,
    "coffee-beans": 0.4,
  };
  const [form, setForm] = useState({ name: "", email: "", phone: "", occasion: "", date: "", message: "" });
  const [quantities, setQuantities] = useState<Record<string, number>>(
    Object.fromEntries(menuIds.map((id) => [id, 0])),
  );
  const [submitting, setSubmitting] = useState(false);
  const [prize, setPrize] = useState<Prize | null>(null);
  useEffect(() => setPrize(getPrize()), []);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const bump = (id: string, delta: number) =>
    setQuantities((q) => {
      const current = q[id] || 0;
      let next: number;
      if (delta > 0) {
        next = current === 0 ? MIN_QTY : Math.min(999, current + 1);
      } else {
        next = current <= MIN_QTY ? 0 : current - 1;
      }
      return { ...q, [id]: next };
    });


  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const selected = menuIds
      .map((id, i) => ({ id, name: items[i].name, quantity: quantities[id] || 0 }))
      .filter((it) => it.quantity > 0);

    if (selected.length === 0) {
      setFeedback({ kind: "error", text: t("form.itemsEmpty") });
      return;
    }

    setSubmitting(true);
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data, error } = await supabase.functions.invoke("submit-order", {
        body: {
          name: form.name,
          email: form.email,
          phone: form.phone,
          occasion: form.occasion,
          pickup_date: form.date,
          message: prize ? `${form.message.slice(0, 1000 - prizeNote(prize).length - 2)}\n\n${prizeNote(prize)}`.trim() : form.message,
          items: selected,
        },
      });

      if (error || (data && (data as { error?: string }).error)) {
        const code = (data as { error?: string } | null)?.error;
        if (code === "rate_limited") {
          setFeedback({ kind: "error", text: t("form.errorRate") });
        } else {
          setFeedback({ kind: "error", text: t("form.errorGeneric") });
        }
      } else {
        setFeedback({ kind: "success", text: t("form.success") });
        if (prize) {
          spendPrize();
          setPrize(null);
        }
        setForm({ name: "", email: "", phone: "", occasion: "", date: "", message: "" });
        setQuantities(Object.fromEntries(menuIds.map((id) => [id, 0])));
      }
    } catch {
      setFeedback({ kind: "error", text: t("form.errorGeneric") });
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <div id="top" className="min-h-screen bg-background text-foreground overflow-x-clip">
      


      {/* NAV */}
      <header className="fixed top-3 left-3 right-3 md:top-4 md:left-8 md:right-8 z-50 px-5 md:px-8 py-2.5 rounded-full flex items-center justify-between text-white bg-[#ec5f8f]/95 shadow-[0_10px_30px_-12px_rgba(150,30,70,.55)]">
        <a href="#top" aria-label="Piacere Sweets"><img src={logoWhite} alt="Piacere Sweets" className="h-11 md:h-12 w-auto -my-1" /></a>
        <nav className="hidden md:flex gap-10 text-xs uppercase tracking-[0.25em] text-white/90">
          <a href="#menu" className="hover:opacity-70 transition-colors">{t("nav.menu")}</a>
          <a href="#story" className="hover:opacity-70 transition-colors">{t("nav.story")}</a>
          <a href="#request" className="hover:opacity-70 transition-colors">{t("nav.order")}</a>
        </nav>
        <div className="flex items-center gap-5">
          <LanguageSwitcher className="text-white/90" activeClass="text-[#5a1430] font-semibold" />
          <a
            href="https://www.instagram.com/piaceresweets"
            target="_blank"
            rel="noreferrer"
            className="text-white hover:opacity-70 transition-colors"
            aria-label="Instagram"
          >
            <Instagram className="w-5 h-5" />
          </a>
        </div>
      </header>

      {/* HOME */}
      <HomeHero />

      {/* BRUNE-STYLE 3D SCROLL STORY */}
      <ScrollStory
        sweets={menuIds.map((id, i) => ({ id, img: items[i].img, name: items[i].name, desc: items[i].desc, price: prices[id] }))}
        onAdd={(id) =>
          setQuantities((q) => ({ ...q, [id]: (q[id] || 0) === 0 ? MIN_QTY : Math.min(999, (q[id] || 0) + MIN_QTY) }))
        }
      />

      {/* ORDER / CONTACT */}
      <section id="order" className="py-28 md:py-40 px-6 md:px-12 text-[#5a1430]" style={{ background: "linear-gradient(170deg, #fde3ec 0%, #f7c3d4 50%, #f2a7c0 100%)" }}>
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.4em] text-[#c2185b] mb-6">{t("order.kicker")}</p>
            <h2 className="font-display text-5xl md:text-6xl leading-tight text-balance">
              {t("order.title1")} <span className="italic text-[#c2185b]">piacere</span> {t("order.title2")}
            </h2>
            <p className="font-body text-[#5a1430]/75 mt-8 text-lg leading-relaxed">
              {t("order.body")}
            </p>
          </div>
          <div className="space-y-6 min-w-0">
            <a
              href="https://www.instagram.com/piaceresweets"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-5 p-6 rounded-2xl bg-white/35 border border-[#5a1430]/15 hover:border-[#c2185b] hover:bg-white/40 transition-all group"
            >
              <Instagram className="w-6 h-6 text-[#c2185b]" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.3em] text-[#5a1430]/55">{t("order.ig")}</p>
                <p className="font-display text-2xl group-hover:text-[#c2185b] transition-colors">@piaceresweets</p>
              </div>
            </a>
            <a
              href="mailto:piaceresweets@hotmail.com"
              className="flex items-center gap-5 p-6 rounded-2xl bg-white/35 border border-[#5a1430]/15 hover:border-[#c2185b] hover:bg-white/40 transition-all group"
            >
              <Mail className="w-6 h-6 text-[#c2185b]" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.3em] text-[#5a1430]/55">{t("order.email")}</p>
                <p className="font-display text-xl md:text-2xl break-all group-hover:text-[#c2185b] transition-colors">piaceresweets@hotmail.com</p>
              </div>
            </a>
            <div className="flex items-center gap-5 p-6 rounded-2xl bg-white/35 border border-[#5a1430]/15">
              <MapPin className="w-6 h-6 text-[#c2185b]" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.3em] text-[#5a1430]/55">{t("order.pickup")}</p>
                <p className="font-display text-2xl">{t("order.pickupVal")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ORDER FORM */}
      <section id="request" className="py-28 md:py-36 pb-40 md:pb-36 px-6 md:px-12 bg-gradient-warm">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12 reveal">
            <p className="text-xs uppercase tracking-[0.4em] text-terracotta mb-4">{t("form.kicker")}</p>
            <h2 className="font-display text-4xl md:text-5xl text-cocoa text-balance">{t("form.title")}</h2>
          </div>
          <form onSubmit={onSubmit} className="reveal grid grid-cols-1 md:grid-cols-2 gap-5 bg-cream p-8 md:p-10 rounded-[2rem] border border-cocoa/10 shadow-soft">
            <input
              required
              maxLength={100}
              placeholder={t("form.name")}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="bg-transparent border-b border-cocoa/20 focus:border-terracotta outline-none px-1 py-3 font-body text-cocoa placeholder:text-cocoa/40 transition-colors"
            />
            <input
              required
              type="email"
              maxLength={255}
              placeholder={t("form.email")}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="bg-transparent border-b border-cocoa/20 focus:border-terracotta outline-none px-1 py-3 font-body text-cocoa placeholder:text-cocoa/40 transition-colors"
            />
            <input
              maxLength={40}
              placeholder={t("form.phone")}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="bg-transparent border-b border-cocoa/20 focus:border-terracotta outline-none px-1 py-3 font-body text-cocoa placeholder:text-cocoa/40 transition-colors"
            />
            <input
              maxLength={100}
              placeholder={t("form.occasion")}
              value={form.occasion}
              onChange={(e) => setForm({ ...form, occasion: e.target.value })}
              className="bg-transparent border-b border-cocoa/20 focus:border-terracotta outline-none px-1 py-3 font-body text-cocoa placeholder:text-cocoa/40 transition-colors"
            />
            <div className="md:col-span-2">
              <label className="block text-[10px] uppercase tracking-[0.3em] text-cocoa/60 mb-1">
                {t("form.date")}
              </label>
              <input
                type="date"
                required
                min={new Date().toISOString().split("T")[0]}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full bg-transparent border-b border-cocoa/20 focus:border-terracotta outline-none px-1 py-3 font-body text-cocoa transition-colors [color-scheme:light]"
              />
            </div>

            {/* Items selector */}
            <div className="md:col-span-2 pt-4">
              <p className="text-[10px] uppercase tracking-[0.3em] text-cocoa/60 mb-4">{t("form.itemsTitle")}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {menuIds.map((id, i) => {
                  const qty = quantities[id] || 0;
                  return (
                    <div
                      key={id}
                      className={`flex items-center justify-between gap-3 p-3 border transition-colors ${qty > 0 ? "border-terracotta bg-rose/20" : "border-cocoa/15 bg-transparent"}`}
                    >
                      <span className="font-display text-lg text-cocoa leading-tight">{items[i].name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          aria-label="decrease"
                          onClick={() => bump(id, -1)}
                          className="w-8 h-8 flex items-center justify-center border border-cocoa/30 text-cocoa hover:bg-cocoa hover:text-cream transition-colors"
                        >
                          −
                        </button>
                        <span className="w-7 text-center font-body text-cocoa tabular-nums">{qty}</span>
                        <button
                          type="button"
                          aria-label="increase"
                          onClick={() => bump(id, 1)}
                          className="w-8 h-8 flex items-center justify-center border border-cocoa/30 text-cocoa hover:bg-cocoa hover:text-cream transition-colors"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <textarea
              maxLength={1000}
              rows={4}
              placeholder={t("form.message")}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="md:col-span-2 bg-transparent border-b border-cocoa/20 focus:border-terracotta outline-none px-1 py-3 font-body text-cocoa placeholder:text-cocoa/40 transition-colors resize-none"
            />

            {feedback && (
              <div className="md:col-span-2">
                {feedback.kind === "success" ? (
                  <div className="relative overflow-hidden bg-cocoa text-cream p-8 md:p-10 text-center border border-cream/20 shadow-elegant">
                    <div className="absolute inset-1 border border-cream/10 pointer-events-none" />
                    <div className="relative z-10 space-y-4">
                      <div className="font-display text-4xl md:text-5xl leading-none">🍫</div>
                      <h3 className="font-display text-2xl md:text-3xl leading-tight">{t("form.thankYouTitle")}</h3>
                      <p className="font-body text-cream/80 text-base md:text-lg leading-relaxed max-w-lg mx-auto">
                        {feedback.text}
                      </p>
                      <button
                        type="button"
                        onClick={() => setFeedback(null)}
                        className="mt-4 inline-block px-8 py-3 bg-cream text-cocoa text-xs uppercase tracking-[0.3em] hover:bg-rose transition-colors duration-500"
                      >
                        {t("form.newOrder")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 text-sm font-body bg-destructive/10 text-destructive border border-destructive/30">
                    {feedback.text}
                  </div>
                )}
              </div>
            )}

            {prize && (
              <div className="md:col-span-2 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-body text-white" style={{ background: "linear-gradient(135deg,#f27aa3,#ec5f8f 55%,#d9467a)" }}>
                <span className="text-2xl leading-none">🎁</span>
                <span>
                  <b className="font-semibold">{t("form.bonus")}</b> <span className="opacity-80">({prize.code})</span>
                </span>
              </div>
            )}

            <div className="md:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4">
              <p className="text-[11px] text-cocoa/50 font-body">{t("form.note")}</p>
              <button
                type="submit"
                disabled={submitting}
                className="px-10 py-4 rounded-full bg-cocoa text-cream text-xs uppercase tracking-[0.3em] hover:bg-terracotta transition-colors duration-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? t("form.sending") : t("form.submit")}
              </button>
            </div>
          </form>

        </div>
      </section>

      {/* GAME CTA */}
      <section className="px-5 md:px-12 py-14 md:py-20 bg-cream">
        <Link
          to="/game"
          className="group relative mx-auto flex max-w-4xl flex-col items-center gap-5 overflow-hidden rounded-[32px] px-7 py-10 text-center md:flex-row md:gap-10 md:px-12 md:text-left"
          style={{ background: "linear-gradient(135deg, #f27aa3 0%, #ec5f8f 55%, #d9467a 100%)" }}
        >
          <span className="pointer-events-none absolute -right-8 -top-10 text-[160px] leading-none opacity-15 md:text-[220px]">🍩</span>
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-white/20 text-5xl transition-transform duration-500 group-hover:-translate-y-2 group-hover:rotate-12">🍩</span>
          <span className="flex-1">
            <span className="block font-display text-3xl font-black text-white md:text-4xl">{t("game.ctaTitle")}</span>
            <span className="mt-2 block text-white/85 md:text-lg">{t("game.ctaBody")}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2 rounded-full bg-[#5a1430] px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition-transform group-active:scale-95">
            <Flame className="h-4 w-4" /> {t("game.ctaBtn")}
          </span>
        </Link>
      </section>

      {/* FAQ */}
      <section className="py-28 md:py-36 px-6 md:px-12 bg-cream">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12 reveal">
            <p className="text-xs uppercase tracking-[0.4em] text-terracotta mb-4">{t("faq.kicker")}</p>
            <h2 className="font-display text-4xl md:text-5xl text-cocoa text-balance">{t("faq.title")}</h2>
          </div>
          <div className="divide-y divide-cocoa/15 border-y border-cocoa/15">
            {faqs.map((f, i) => {
              const isOpen = openFaq === i;
              return (
                <div key={i} className="reveal" style={{ transitionDelay: `${i * 60}ms` }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full flex items-center justify-between gap-6 py-6 text-left group"
                    aria-expanded={isOpen}
                  >
                    <span className="font-display text-xl md:text-2xl text-cocoa group-hover:text-terracotta transition-colors">
                      {f.q}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-cocoa/60 shrink-0 transition-transform duration-500 ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  <div
                    className={`grid transition-all duration-500 ease-out ${isOpen ? "grid-rows-[1fr] opacity-100 pb-6" : "grid-rows-[0fr] opacity-0"}`}
                  >
                    <p className="overflow-hidden font-body text-cocoa/75 leading-relaxed">{f.a}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <EndTag />

      {/* FOOTER */}

      <footer className="py-12 px-6 bg-[#ec5f8f] text-center">
        <img src={logoWhite} alt="Piacere Sweets" className="mx-auto w-[200px] md:w-[240px] h-auto" loading="lazy" />
        <p className="text-[10px] uppercase tracking-[0.4em] text-white/75 mt-3">
          {t("footer.tag")}
        </p>
        <Link to="/game" className="mt-5 inline-block text-xs font-semibold text-white/90 underline underline-offset-4">
          🍩 {t("game.title")}
        </Link>
      </footer>

    </div>
  );
};

export default Index;
