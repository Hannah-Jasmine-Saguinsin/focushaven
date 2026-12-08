export const atmospheres = {
  daylight: "linear-gradient(165deg,#fff4d9 20%,#c9b995 100%)",
  golden: "linear-gradient(155deg,#ffe9c1,#d6a17b)",
  twilight: "linear-gradient(155deg,#e8ddef,#9b93b4)",
  midnight: "linear-gradient(155deg,#293345,#151c29)",
  rainy: "linear-gradient(155deg,#e1e8e8,#98a9ad)",
} as const;

export const themes = {
  honey: ["#b58a43", "#f8e3a5"],
  matcha: ["#71855a", "#dce7c8"],
  rose: ["#a96678", "#f4d9de"],
  lavender: ["#8071aa", "#e5ddf5"],
  ocean: ["#527e9d", "#d5e7f1"],
  mocha: ["#92705a", "#e7d6c4"],
} as const;

export type Appearance = {
  atmosphere: keyof typeof atmospheres;
  theme: keyof typeof themes;
  customAccent: string | null;
};

export const defaultAppearance: Appearance = { atmosphere: "daylight", theme: "honey", customAccent: null };

function hasKey<T extends object>(object: T, key: unknown): key is keyof T {
  return typeof key === "string" && Object.hasOwn(object, key);
}

export function normalizeAppearance(value: unknown): Appearance {
  const saved = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const atmosphere = "atmosphere" in saved ? saved.atmosphere : undefined;
  const theme = "theme" in saved ? saved.theme : undefined;
  const customAccent = "customAccent" in saved ? saved.customAccent : undefined;
  return {
    atmosphere: hasKey(atmospheres, atmosphere) ? atmosphere : defaultAppearance.atmosphere,
    theme: hasKey(themes, theme) ? theme : defaultAppearance.theme,
    customAccent: typeof customAccent === "string" && /^#[0-9a-f]{6}$/i.test(customAccent) ? customAccent : null,
  };
}

function tint(hex: string) {
  const channels = [1, 3, 5].map((index) => {
    const channel = Number.parseInt(hex.slice(index, index + 2), 16);
    return Math.round(channel * .25 + 255 * .75).toString(16).padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

export function applyAppearance({ atmosphere, theme, customAccent }: Appearance) {
  const root = document.documentElement;
  const [accent, soft] = themes[theme];
  root.style.setProperty("--fh-bg", atmospheres[atmosphere]);
  root.style.setProperty("--fh-accent", customAccent ?? accent);
  root.style.setProperty("--fh-accent-soft", customAccent ? tint(customAccent) : soft);
  root.dataset.atmosphere = atmosphere;
}
