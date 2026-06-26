import React, { useState } from "react";
import { Palette, ChevronDown } from "lucide-react";
import type { ThemeData } from "@/lib/theme";
import { THEME_PRESETS, DEFAULT_THEME } from "@/lib/theme";

interface Props {
  value?: Partial<ThemeData>;
  onChange: (theme: Partial<ThemeData>) => void;
}

export function ThemeEditor({ value = {}, onChange }: Props) {
  const current = { ...DEFAULT_THEME, ...value };
  const [expanded, setExpanded] = useState(false);

  const setColor = (key: keyof ThemeData, color: string) => {
    onChange({ ...current, [key]: color });
  };

  const setButtonStyle = (style: string) => {
    onChange({ ...current, buttonStyle: style as any });
  };

  const setFont = (font: string) => {
    onChange({ ...current, font: font as any });
  };

  const applyPreset = (presetId: string) => {
    const preset = THEME_PRESETS[presetId];
    if (preset) {
      onChange(preset.data);
    }
  };

  return (
    <div className="space-y-4">
      {/* Preset Selector */}
      <div>
        <label className="text-[10px] uppercase tracking-[0.2em] text-white/50 block mb-3">
          <Palette className="inline size-3 mr-2" />
          Theme Presets
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {Object.entries(THEME_PRESETS).map(([id, preset]) => {
            const isActive =
              current.primary === preset.data.primary &&
              current.background === preset.data.background;
            return (
              <button
                key={id}
                type="button"
                onClick={() => applyPreset(id)}
                className={`p-2 rounded border transition-all text-[9px] uppercase tracking-[0.15em] ${
                  isActive
                    ? "border-gold bg-gold/10"
                    : "border-white/10 hover:border-white/30"
                }`}
              >
                <div
                  className="h-8 w-full rounded mb-1"
                  style={{
                    background: `linear-gradient(135deg, ${preset.data.background} 0%, ${preset.data.primary} 100%)`,
                  }}
                />
                <div className="text-[8px] text-white/70">{preset.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Custom Colors */}
      <div className="border border-white/10 rounded">
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="w-full px-4 py-3 flex items-center justify-between hover:bg-white/[0.02] transition-colors"
        >
          <span className="text-[10px] uppercase tracking-[0.2em] text-white/60">
            Custom Colors
          </span>
          <ChevronDown
            className={`size-4 text-white/40 transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>

        {expanded && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 border-t border-white/10">
            {/* Primary Color */}
            <ColorField
              label="Primary (Accent)"
              value={current.primary || "#D4AF37"}
              onChange={(color) => setColor("primary", color)}
            />

            {/* Secondary Color */}
            <ColorField
              label="Secondary"
              value={current.secondary || "#161616"}
              onChange={(color) => setColor("secondary", color)}
            />

            {/* Background Color */}
            <ColorField
              label="Background"
              value={current.background || "#0A0A0A"}
              onChange={(color) => setColor("background", color)}
            />

            {/* Text Color */}
            <ColorField
              label="Text"
              value={current.text || "#FFFFFF"}
              onChange={(color) => setColor("text", color)}
            />
          </div>
        )}
      </div>

      {/* Button Style Selector */}
      <div>
        <label className="text-[10px] uppercase tracking-[0.2em] text-white/50 block mb-2">
          Button Style
        </label>
        <div className="grid grid-cols-3 gap-2">
          {["gold", "outline", "glass"].map((style) => (
            <button
              key={style}
              type="button"
              onClick={() => setButtonStyle(style)}
              className={`px-3 py-2 text-[9px] uppercase tracking-[0.15em] border rounded transition-colors ${
                current.buttonStyle === style
                  ? "border-gold bg-gold/10 text-gold"
                  : "border-white/10 text-white/50 hover:border-white/30"
              }`}
            >
              {style}
            </button>
          ))}
        </div>
      </div>

      {/* Font Selector */}
      <div>
        <label className="text-[10px] uppercase tracking-[0.2em] text-white/50 block mb-2">
          Font
        </label>
        <div className="grid grid-cols-2 gap-2">
          {["sans", "serif"].map((font) => (
            <button
              key={font}
              type="button"
              onClick={() => setFont(font)}
              className={`px-3 py-2 text-[9px] uppercase tracking-[0.15em] border rounded transition-colors ${
                current.font === font
                  ? "border-gold bg-gold/10 text-gold"
                  : "border-white/10 text-white/50 hover:border-white/30"
              }`}
              style={{
                fontFamily: font === "serif" ? "var(--font-serif)" : "var(--font-sans)",
              }}
            >
              {font}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div>
      <label className="text-[9px] uppercase tracking-[0.15em] text-white/50 block mb-1">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-10 h-10 rounded border border-white/10 cursor-pointer"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-2 py-1 text-[9px] bg-transparent border border-white/10 rounded text-white/60 font-mono"
          placeholder="#000000"
        />
      </div>
    </div>
  );
}
