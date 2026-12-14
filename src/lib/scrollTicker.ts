/**
 * One shared animation clock for everything that follows the scroll.
 *
 * - Every subscriber runs inside the same requestAnimationFrame, right before
 *   the browser paints, so scroll-driven scenes never trail the scroll.
 * - On computers with a mouse wheel the page scroll itself is eased toward the
 *   wheel target (like smooth-scroll libraries do), so 3D scenes glide instead
 *   of jumping 100px per wheel notch. Touch devices keep native scrolling.
 */

type Fn = () => void;

const subs = new Set<Fn>();
let raf = 0;
let lastTime = 0;

const smooth = { enabled: false, running: false, target: 0, current: 0 };

const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

const frame = (time: number) => {
  raf = 0;
  const dt = lastTime ? Math.min(64, time - lastTime) : 16.7;
  lastTime = time;

  if (smooth.running) {
    smooth.target = Math.max(0, Math.min(maxScroll(), smooth.target));
    const d = smooth.target - smooth.current;
    smooth.current += d * (1 - Math.exp(-dt / 95));
    if (Math.abs(d) < 0.4) {
      smooth.current = smooth.target;
      smooth.running = false;
    }
    window.scrollTo(0, smooth.current);
  }

  subs.forEach((fn) => fn());

  if (smooth.running) raf = requestAnimationFrame(frame);
  else lastTime = 0;
};

export const requestTick = () => {
  if (!raf) raf = requestAnimationFrame(frame);
};

export const onTick = (fn: Fn) => {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
};

/** Scroll to a page position, eased on desktop, native smooth elsewhere. */
export const scrollToY = (y: number) => {
  if (smooth.enabled) {
    if (!smooth.running) smooth.current = window.scrollY;
    smooth.target = y;
    smooth.running = true;
    requestTick();
  } else {
    window.scrollTo({ top: y, behavior: "smooth" });
  }
};

const scrollsItself = (el: Element | null) => {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.closest("[role=dialog]")) return true;
    const oy = getComputedStyle(n).overflowY;
    if ((oy === "auto" || oy === "scroll") && n.scrollHeight > n.clientHeight) return true;
  }
  return false;
};

let installed = false;

export const installScrollTicker = () => {
  if (installed || typeof window === "undefined") return;
  installed = true;

  window.addEventListener("scroll", () => {
    // Keyboard, scrollbar drag or an anchor jump moved the page: follow it.
    if (smooth.running && Math.abs(window.scrollY - smooth.current) > 2) smooth.running = false;
    if (!smooth.running) smooth.current = smooth.target = window.scrollY;
    requestTick();
  }, { passive: true });
  window.addEventListener("resize", requestTick);

  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || calm) return;

  smooth.enabled = true;
  // In-page links (#request, #menu…) glide with the same easing.
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest?.('a[href^="#"]');
    const id = a?.getAttribute("href")?.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    scrollToY(target.getBoundingClientRect().top + window.scrollY);
    history.replaceState(null, "", `#${id}`);
  });
  window.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.defaultPrevented || scrollsItself(e.target as Element)) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      if (!smooth.running) smooth.current = smooth.target = window.scrollY;
      smooth.target = Math.max(0, Math.min(maxScroll(), smooth.target + e.deltaY * unit));
      smooth.running = true;
      requestTick();
    },
    { passive: false },
  );
};
