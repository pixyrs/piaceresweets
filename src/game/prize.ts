/** The prize for finishing Piacere Flap: a code saved on this device and sent with the next order. */
const KEY = "piacere-flap-prize";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type Prize = { code: string; at: string };

export const getPrize = (): Prize | null => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Prize) : null;
  } catch {
    return null;
  }
};

/** Returns the existing unused prize, or creates a new one. */
export const claimPrize = (): Prize => {
  const existing = getPrize();
  if (existing) return existing;
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const code = "FLAP-" + Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  const prize = { code, at: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(prize));
  } catch {
    /* private mode: the code is still shown on screen */
  }
  return prize;
};

export const spendPrize = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
};

/** Line added to the order message so the bakery sees it with the order. */
export const prizeNote = (p: Prize) => `[Piacere Flap pobednik ${p.code}: dodati kolačići na poklon]`;
