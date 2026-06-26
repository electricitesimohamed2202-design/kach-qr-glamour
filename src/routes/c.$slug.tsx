import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase as clientSupabase } from "@/integrations/supabase/client.server";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { themeDataToStyleProps } from "@/lib/theme";
import type { ThemeData } from "@/lib/theme";
import {
  Phone, MessageCircle, Globe, Instagram, Facebook, Youtube, Send,
  MapPin, Clock, FileText, Share2, UserPlus, Music2, Download, X,
} from "lucide-react";
import { toast } from "sonner";

function sanitizeUrl(url?: string | null) {
  if (!url) return null;
  try {
    const u = new URL(url, "https://example.invalid");
    if (!["http:", "https:", "mailto:", "tel:"].includes(u.protocol)) return null;
    return url;
  } catch {
    return null;
  }
}

function sanitizeFilename(name = "contact") {
  return name.replace(/[\/\\?%*:|"<>]/g, "").slice(0, 120) || "contact";
}

export const Route = createFileRoute("/c/$slug")({
  loader: async ({ params, request }) => {
    const slug = params.slug;
    if (!slug) return { notFound: true };
    const { data } = await clientSupabase.from("clients").select("*").eq("slug", slug).maybeSingle();
    if (!data) return { notFound: true };
    return { client: data };
  },
  head: ({ loaderData }) => {
    const c: Tables<"clients"> | undefined = loaderData?.client;
    const title = c ? `${c.business_name} — Kach QR Code` : "Profile — Kach QR Code";
    const description = c?.description ?? "View a premium digital profile.";
    const ogImage = c?.cover_url ?? c?.logo_url ?? undefined;
    const themeData = c?.theme_data as Partial<ThemeData> | undefined;

    // Inject theme CSS variables for SSR
    const themeCss = themeData
      ? `:root { --theme-primary: ${themeData.primary || "#D4AF37"}; --theme-secondary: ${themeData.secondary || "#161616"}; --theme-background: ${themeData.background || "#0A0A0A"}; --theme-text: ${themeData.text || "#FFFFFF"}; --theme-buttonStyle: ${themeData.buttonStyle || "gold"}; --theme-font: ${themeData.font || "sans"}; }`
      : "";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        ...(ogImage ? [{ property: "og:image", content: ogImage }] : []),
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [],
      ...(themeCss ? { inlineStyles: themeCss } : {}),
    };
  },
  component: ClientPage,
});

function ClientPage() {
  const { slug } = Route.useParams();
  const loaderData = Route.useLoaderData() as { client?: Tables<"clients">; notFound?: boolean } | undefined;
  const cServer = loaderData?.client ?? null;
  const [c, setC] = useState<Tables<"clients"> | null>(cServer);
  const [loading, setLoading] = useState(!cServer);
  const [missing, setMissing] = useState<boolean>(Boolean(loaderData?.notFound));
  const [lightbox, setLightbox] = useState<string | null>(null);

  // Apply theme CSS variables on client-side for hydration compatibility
  useEffect(() => {
    if (c?.theme_data) {
      const themeData = c.theme_data as Partial<ThemeData>;
      const styles = {
        "--theme-primary": themeData.primary || "#D4AF37",
        "--theme-secondary": themeData.secondary || "#161616",
        "--theme-background": themeData.background || "#0A0A0A",
        "--theme-text": themeData.text || "#FFFFFF",
        "--theme-buttonStyle": themeData.buttonStyle || "gold",
        "--theme-font": themeData.font || "sans",
      };
      Object.entries(styles).forEach(([key, value]) => {
        document.documentElement.style.setProperty(key as string, value as string);
      });
    }
  }, [c]);

  useEffect(() => {
    if (!c) {
      (async () => {
        try {
          const { data } = await supabase.from("clients").select("*").eq("slug", slug).maybeSingle();
          if (!data) setMissing(true);
          else setC(data);
        } finally {
          setLoading(false);
        }
      })();
    } else {
      setLoading(false);
    }

    if (c) {
      (async () => {
        try {
          await supabase.from("qr_scans").insert({
            client_id: c.id,
            user_agent: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 500) : null,
            referrer: typeof document !== "undefined" ? document.referrer.slice(0, 500) || null : null,
          });
        } catch {
          // logging failure is non-critical
        }
      })();
    }
  }, [slug, c]);

  if (loading) return <div className="min-h-screen grid place-items-center text-white/40 uppercase tracking-[0.3em] text-xs" style={{ backgroundColor: "var(--theme-background, #0A0A0A)" }}>Loading</div>;
  if (missing || !c) return <NotFoundProfile />;

  const publicUrl = typeof window !== "undefined" ? window.location.href : "";
  const themeData = c.theme_data as Partial<ThemeData> | undefined;

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try { await navigator.share({ title: c.business_name, url: publicUrl }); } catch {}
    } else {
      await navigator.clipboard.writeText(publicUrl);
      toast.success("Link copied");
    }
  }

  function saveContact() {
    if (!c) return;
    const safeName = sanitizeFilename(c.business_name);
    const vcard = [
      "BEGIN:VCARD", "VERSION:3.0",
      `FN:${c.business_name}`,
      c.tagline ? `TITLE:${c.tagline}` : "",
      c.phone ? `TEL;TYPE=CELL:${c.phone}` : "",
      c.whatsapp ? `TEL;TYPE=WORK:${c.whatsapp}` : "",
      c.email ? `EMAIL:${c.email}` : "",
      c.website ? `URL:${c.website}` : "",
      c.address ? `ADR:;;${c.address};;;;` : "",
      "END:VCARD",
    ].filter(Boolean).join("\n");
    const blob = new Blob([vcard], { type: "text/vcard" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeName}.vcf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const socials: Array<{ key: keyof Tables<"clients">; label: string; Icon: any }> = [
    { key: "instagram", label: "Instagram", Icon: Instagram },
    { key: "facebook", label: "Facebook", Icon: Facebook },
    { key: "tiktok", label: "TikTok", Icon: Music2 },
    { key: "youtube", label: "YouTube", Icon: Youtube },
    { key: "telegram", label: "Telegram", Icon: Send },
    { key: "website", label: "Website", Icon: Globe },
  ];
  const activeSocials = socials.filter((s) => Boolean(sanitizeUrl(c[s.key] as any)));
  const gallery = Array.isArray(c.gallery) ? (c.gallery as string[]) : [];

  return (
    <div className="min-h-screen text-white overflow-x-hidden" style={{ backgroundColor: "var(--theme-background, #0A0A0A)", color: "var(--theme-text, #FFFFFF)" }}>
      {/* ambient glows */}
      <div className="fixed top-[-15%] right-[-15%] w-[70%] h-[50%] blur-[140px] pointer-events-none opacity-10" style={{ backgroundColor: "var(--theme-primary, #D4AF37)" }} />
      <div className="fixed bottom-[-10%] left-[-10%] w-[60%] h-[40%] blur-[120px] pointer-events-none opacity-5" style={{ backgroundColor: "var(--theme-primary, #D4AF37)" }} />

      <main className="relative max-w-md mx-auto pb-20">
        {/* Cover */}
        <header className="relative h-72 sm:h-80 overflow-hidden animate-fade-in">
          {c.cover_url ? (
            <img src={c.cover_url} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br" style={{ backgroundImage: `linear-gradient(135deg, var(--theme-secondary, #161616), var(--theme-background, #0A0A0A))` }} />
          )}
          <div className="absolute inset-0" style={{ backgroundImage: `linear-gradient(to bottom, var(--theme-background, #0A0A0A) 0%, rgba(0,0,0,0.5) 50%, var(--theme-background, #0A0A0A) 100%)` }} />
          <div className="absolute inset-x-6 bottom-0 h-px" style={{ backgroundImage: `linear-gradient(90deg, transparent, var(--theme-primary, #D4AF37), transparent)`, opacity: 0.4 }} />
        </header>

        <div className="px-6 -mt-20 relative">
          {/* Logo + identity */}
          <div className="flex flex-col items-center text-center animate-fade-in">
            <div className="relative">
              <div className="absolute inset-0 rounded-full blur-2xl scale-110" style={{ backgroundColor: `var(--theme-primary, #D4AF37)`, opacity: 0.2 }} />
              <div className="relative size-36 rounded-full border p-[3px] shadow-lg" style={{ borderColor: `var(--theme-primary, #D4AF37)`, backgroundColor: "var(--theme-background, #0A0A0A)", boxShadow: `0 0 40px -10px var(--theme-primary, #D4AF37)` }}>
                <div className="size-full rounded-full border overflow-hidden" style={{ borderColor: `var(--theme-primary, #D4AF37)`, backgroundColor: "var(--theme-secondary, #161616)", opacity: 0.5 }}>
                  {c.logo_url ? (
                    <img src={c.logo_url} alt={c.business_name} className="size-full object-cover" />
                  ) : (
                    <div className="size-full grid place-items-center font-serif text-5xl" style={{ color: "var(--theme-primary, #D4AF37)" }}>
                      {c.business_name.charAt(0)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <span className="h-px w-8" style={{ backgroundColor: `var(--theme-primary, #D4AF37)`, opacity: 0.4 }} />
              <span className="text-[9px] uppercase tracking-[0.4em]" style={{ color: `var(--theme-primary, #D4AF37)`, opacity: 0.7 }}>Présenté par Kach</span>
              <span className="h-px w-8" style={{ backgroundColor: `var(--theme-primary, #D4AF37)`, opacity: 0.4 }} />
            </div>

            <h1 className="mt-3 font-serif text-4xl sm:text-5xl tracking-tight leading-tight" style={{ color: "var(--theme-primary, #D4AF37)" }}>{c.business_name}</h1>
            {c.tagline && (
              <p className="mt-3 text-[11px] uppercase tracking-[0.3em] font-medium" style={{ color: "var(--theme-text, #FFFFFF)", opacity: 0.7 }}>{c.tagline}</p>
            )}

            {c.description && (
              <p className="text-sm leading-relaxed italic mt-5 max-w-xs font-serif" style={{ color: "var(--theme-text, #FFFFFF)", opacity: 0.65 }}>
                "{c.description}"
              </p>
            )}
          </div>

          {/* Primary actions */}
          <div className="mt-10 space-y-3 animate-fade-in">
            <div className="grid grid-cols-2 gap-3">
              {c.phone ? (
                <a href={`tel:${c.phone}`} className="flex items-center justify-center gap-2 py-4 font-semibold text-xs uppercase tracking-[0.2em] rounded transition-all hover:opacity-90" style={{ backgroundColor: "var(--theme-primary, #D4AF37)", color: "var(--theme-background, #0A0A0A)" }}>
                  <Phone className="size-4" strokeWidth={2.5} /> Call Now
                </a>
              ) : <div />}
              {c.whatsapp ? (
                <a href={`https://wa.me/${c.whatsapp.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer"
                  className="flex items-center justify-center gap-2 py-4 font-semibold text-xs uppercase tracking-[0.2em] rounded transition-all border hover:opacity-80"
                  style={{ borderColor: `var(--theme-primary, #D4AF37)`, color: "var(--theme-primary, #D4AF37)", backgroundColor: `var(--theme-primary, #D4AF37)20` }}>
                  <MessageCircle className="size-4" strokeWidth={2.5} /> WhatsApp
                </a>
              ) : <div />}
            </div>

            {c.maps_url && (
              <a href={c.maps_url} target="_blank" rel="noreferrer"
                className="flex items-center justify-center gap-2 w-full py-4 font-medium text-xs uppercase tracking-[0.2em] rounded transition-all border"
                style={{ borderColor: "currentColor", color: "var(--theme-primary, #D4AF37)", backgroundColor: "transparent" }}>
                <MapPin className="size-4" strokeWidth={2} /> View on Google Maps
              </a>
            )}
          </div>

          {/* Social icons row */}
          {activeSocials.length > 0 && (
            <section className="mt-12 animate-fade-in">
              <SectionHeader label="Connect" />
              <div className="flex flex-wrap justify-center gap-3">
                {activeSocials.map(({ key, label, Icon }) => (
                  <a key={label} href={sanitizeUrl(c[key] as any) as string} target="_blank" rel="noreferrer" aria-label={label}
                    className="group relative size-12 grid place-items-center border rounded-full transition-all hover:scale-110"
                    style={{ borderColor: `var(--theme-primary, #D4AF37)`, backgroundColor: `var(--theme-primary, #D4AF37)05` }}>
                    <Icon className="size-4 transition-colors group-hover:opacity-80" style={{ color: "var(--theme-primary, #D4AF37)" }} strokeWidth={1.75} />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Hours */}
          {c.business_hours && (
            <section className="mt-12 animate-fade-in">
              <SectionHeader label="Business Hours" Icon={Clock} />
              <div className="border rounded p-5" style={{ borderColor: `var(--theme-primary, #D4AF37)`, backgroundImage: `linear-gradient(135deg, var(--theme-primary, #D4AF37), transparent)`, backgroundClip: "padding-box", opacity: 0.15 }}>
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed" style={{ color: "var(--theme-text, #FFFFFF)", opacity: 0.85 }}>{c.business_hours}</pre>
              </div>
            </section>
          )}

          {/* Address */}
          {c.address && (
            <section className="mt-8 animate-fade-in">
              <SectionHeader label="Address" Icon={MapPin} />
              <p className="text-sm leading-relaxed" style={{ color: "var(--theme-text, #FFFFFF)", opacity: 0.8 }}>{c.address}</p>
            </section>
          )}

          {/* Gallery */}
          {gallery.length > 0 && (
            <section className="mt-12 animate-fade-in">
              <SectionHeader label="Gallery" />
              <div className="grid grid-cols-2 gap-2">
                {gallery.map((src, i) => (
                  <button key={i} onClick={() => setLightbox(src)}
                    className="group relative aspect-square overflow-hidden border transition-colors hover:scale-105"
                    style={{ borderColor: `var(--theme-primary, #D4AF37)`, opacity: 0.6, "--hover-opacity": 1 } as React.CSSProperties}>
                    <img src={src} alt="" loading="lazy" width={400} height={400}
                      className="size-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    <div className="absolute inset-0 transition-colors group-hover:opacity-20" style={{ backgroundColor: "var(--theme-background, #0A0A0A)" }} />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* PDF */}
          {c.pdf_url && (
            <a href={sanitizeUrl(c.pdf_url) as string} target="_blank" rel="noreferrer"
              className="mt-12 flex items-center justify-between py-5 px-5 border rounded transition-all animate-fade-in hover:opacity-80"
              style={{ borderColor: `var(--theme-primary, #D4AF37)`, backgroundColor: `var(--theme-primary, #D4AF37)05` }}>
              <span className="text-sm font-medium flex items-center gap-3"><FileText className="size-5" style={{ color: "var(--theme-primary, #D4AF37)" }} /> View Brochure</span>
              <Download className="size-4" style={{ color: "var(--theme-primary, #D4AF37)" }} />
            </a>
          )}

          {/* Save + Share */}
          <div className="mt-12 grid grid-cols-2 gap-3 animate-fade-in">
            <button onClick={saveContact}
              className="flex flex-col items-center justify-center gap-2 py-5 rounded transition-all border group"
              style={{ borderColor: "currentColor", backgroundColor: "transparent" }}>
              <UserPlus className="size-5" style={{ color: "var(--theme-primary, #D4AF37)" }} strokeWidth={1.75} />
              <span className="text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--theme-text, #FFFFFF)", opacity: 0.8 }}>Save Contact</span>
            </button>
            <button onClick={share}
              className="flex flex-col items-center justify-center gap-2 py-5 font-semibold rounded transition-all hover:opacity-90"
              style={{ backgroundColor: "var(--theme-primary, #D4AF37)", color: "var(--theme-background, #0A0A0A)" }}>
              <Share2 className="size-5" strokeWidth={2} />
              <span className="text-[10px] uppercase tracking-[0.25em]">Share Profile</span>
            </button>
          </div>

          <footer className="mt-16 pt-8 text-center" style={{ borderTopColor: `var(--theme-primary, #D4AF37)`, borderTopStyle: "solid", borderTopWidth: "1px", opacity: 0.1 }}>
            <div className="flex items-center justify-center gap-3 mb-3">
              <span className="h-px w-6" style={{ backgroundColor: "var(--theme-primary, #D4AF37)" }} />
              <span className="font-serif italic text-xs" style={{ color: "var(--theme-primary, #D4AF37)", opacity: 0.6 }}>Kach</span>
              <span className="h-px w-6" style={{ backgroundColor: "var(--theme-primary, #D4AF37)" }} />
            </div>
            <Link to="/" className="text-[9px] uppercase tracking-[0.35em] transition-colors hover:opacity-100" style={{ color: "var(--theme-text, #FFFFFF)", opacity: 0.3 }}>
              Powered by Kach QR Code
            </Link>
          </footer>
        </div>
      </main>

      {/* Lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 backdrop-blur-sm grid place-items-center p-6 animate-fade-in"
          style={{ backgroundColor: "var(--theme-background, #0A0A0A)", opacity: 0.95 }}>
          <button onClick={() => setLightbox(null)}
            className="absolute top-5 right-5 size-10 grid place-items-center border rounded-full transition-colors"
            style={{ borderColor: "var(--theme-primary, #D4AF37)", color: "var(--theme-primary, #D4AF37)" }}>
            <X className="size-4" />
          </button>
          <img src={lightbox} alt="" className="max-h-[85vh] max-w-full object-contain border" style={{ borderColor: "var(--theme-primary, #D4AF37)" }} />
        </div>
      )}
    </div>
  );
}

function SectionHeader({ label, Icon }: { label: string; Icon?: any }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="h-px flex-1" style={{ backgroundImage: `linear-gradient(90deg, transparent, var(--theme-primary, #D4AF37))`, opacity: 0.3 }} />
      <h3 className="text-[10px] uppercase tracking-[0.35em] flex items-center gap-2" style={{ color: "var(--theme-primary, #D4AF37)", opacity: 0.8 }}>
        {Icon && <Icon className="size-3" />} {label}
      </h3>
      <span className="h-px flex-1" style={{ backgroundImage: `linear-gradient(90deg, var(--theme-primary, #D4AF37), transparent)`, opacity: 0.3 }} />
    </div>
  );
}

function NotFoundProfile() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6 text-center" style={{ backgroundColor: "var(--theme-background, #0A0A0A)", color: "var(--theme-text, #FFFFFF)" }}>
      <div>
        <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: "var(--theme-primary, #D4AF37)", opacity: 0.7 }}>404</p>
        <h1 className="font-serif text-4xl mt-2">Profile not found</h1>
        <Link to="/" className="mt-6 inline-block text-xs uppercase tracking-[0.2em] transition-colors hover:opacity-80" style={{ color: "var(--theme-primary, #D4AF37)" }}>Return Home</Link>
      </div>
    </div>
  );
}
