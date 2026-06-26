/**
 * Theme utilities for Kach QR Code
 * Converts theme_data JSON to CSS custom properties
 */

export type ThemeData = {
  primary?: string;
  secondary?: string;
  background?: string;
  text?: string;
  buttonStyle?: "gold" | "outline" | "glass";
  font?: "sans" | "serif";
};

export const DEFAULT_THEME: ThemeData = {
  primary: "#D4AF37",
  secondary: "#161616",
  background: "#0A0A0A",
  text: "#FFFFFF",
  buttonStyle: "gold",
  font: "sans",
};

export const THEME_PRESETS: Record<string, { label: string; data: ThemeData }> = {
  obsidian: {
    label: "Obsidian Gold",
    data: {
      primary: "#D4AF37",
      secondary: "#161616",
      background: "#0A0A0A",
      text: "#FFFFFF",
      buttonStyle: "gold",
      font: "sans",
    },
  },
  ivory: {
    label: "Ivory Gold",
    data: {
      primary: "#C8A951",
      secondary: "#F0EAE0",
      background: "#F5F1E8",
      text: "#0A0A0A",
      buttonStyle: "gold",
      font: "serif",
    },
  },
  emerald: {
    label: "Emerald Noir",
    data: {
      primary: "#1F8A6B",
      secondary: "#0B1F1A",
      background: "#051A14",
      text: "#E8F5F1",
      buttonStyle: "outline",
      font: "sans",
    },
  },
  ruby: {
    label: "Ruby Velvet",
    data: {
      primary: "#B8324A",
      secondary: "#1A0608",
      background: "#0F0204",
      text: "#F5E8EB",
      buttonStyle: "glass",
      font: "serif",
    },
  },
  midnight: {
    label: "Midnight Blue",
    data: {
      primary: "#4A9EFF",
      secondary: "#0D1B2A",
      background: "#010E1A",
      text: "#E0E9FF",
      buttonStyle: "outline",
      font: "sans",
    },
  },
};

/**
 * Convert theme_data to CSS custom properties string
 * Safe for SSR injection
 */
export function themeDataToCss(themeData?: Partial<ThemeData>): string {
  const merged = { ...DEFAULT_THEME, ...themeData };
  const allowedKeys = ["primary", "secondary", "background", "text", "buttonStyle", "font"];
  
  const cssVars = Object.entries(merged)
    .filter(([k]) => allowedKeys.includes(k))
    .map(([k, v]) => {
      // Sanitize: ensure colors are hex or named, not arbitrary strings
      if (["primary", "secondary", "background", "text"].includes(k)) {
        // Basic hex validation: #HHH or #HHHHHH or named colors
        if (typeof v === "string" && (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v) || /^[a-z]+$/i.test(v))) {
          return `--theme-${k}: ${v};`;
        }
        return `--theme-${k}: ${DEFAULT_THEME[k as keyof ThemeData]};`;
      }
      return `--theme-${k}: ${v};`;
    })
    .join(" ");

  return `:root { ${cssVars} }`;
}

/**
 * Convert theme_data to inline style object for React
 */
export function themeDataToStyleProps(themeData?: Partial<ThemeData>): React.CSSProperties {
  const merged = { ...DEFAULT_THEME, ...themeData };
  return {
    ["--theme-primary" as any]: merged.primary,
    ["--theme-secondary" as any]: merged.secondary,
    ["--theme-background" as any]: merged.background,
    ["--theme-text" as any]: merged.text,
    ["--theme-buttonStyle" as any]: merged.buttonStyle,
    ["--theme-font" as any]: merged.font,
  };
}

/**
 * Get preset by ID, or return default
 */
export function getPreset(id: string): ThemeData {
  return THEME_PRESETS[id]?.data ?? DEFAULT_THEME;
}
