import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase as clientSupabase } from "@/integrations/supabase/client.server"; // server supabase client for loader
import { supabase } from "@/integrations/supabase/client"; // client supabase for navigator/referrer logging
import type { Tables } from "@/integrations/supabase/types";
import {
  Phone, MessageCircle, Globe, Instagram, Facebook, Youtube, Send,
  MapPin, Clock, FileText, Share2, UserPlus, Music2, Download, X,
} from "lucide-react";
import { toast } from "sonner";

function sanitizeUrl(url?: string | null) {
  if (!url) return null;
  try {
    // use URL parsing to validate protocol; allow http(s), mailto, tel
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
    // Note: optional server-side scan logging could be done here using request headers (UA/IP),
    // but be mindful of privacy. We keep client-side scan logging for richer client-only info.
    return { client: data };
  },
  head: ({ loaderData }) => {
    const c: Tables<"clients"> | undefined = loaderData?.client;
    const title = c ? `${c.business_name} — Kach QR Code` : "Profile — Kach QR Code";
    const description = c?.description ?? "View a premium digital profile.";
    const ogImage = c?.cover_url ?? c?.logo_url ?? undefined;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        ...(ogImage ? [{ property: "og:image", content: ogImage }] : []),
        { name: "twitter:card", content: "summary_large_image" },
      ],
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

  useEffect(() => {
    // If we didn't have server data (fallback), fetch on client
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

    // Client-side scan logging for navigator and document.referrer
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

  if (loading) return <div className="min-h-screen bg-obsidian grid place-items-center text-white/40 uppercase tracking-[0.3em] text-xs">Loading</div>;
  if (missing || !c) return <NotFoundProfile />;

  const publicUrl = typeof window !== "undefined" ? window.location.href : "";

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
    <div className="min-h-screen bg-obsidian text-white overflow-x-hidden">
      {/* ambient glows */}
      <div className="fixed top-[-15%] right-[-15%] w-[70%] h-[50%] bg-gold/[0.07] blur-[140px] pointer-events-none" />
      <div className="fixed bottom-[-10%] left-[-10%] w-[60%] h-[40%] bg-gold/[0.05] blur-[120px] pointer-events-none" />

      <main className="relative max-w-md mx-auto pb-20">
        {/* Cover */}
        <header className="relative h-72 sm:h-80 overflow-hidden animate-fade-in">
          {c.cover_url ? (
            <img src={c.cover_url} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-onyx via-obsidian to-black" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-obsidian/30 via-obsidian/40 to-obsidian" />
          <div className="absolute inset-x-6 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
        </header>

        <div className="px-6 -mt-20 relative">
          {/* Logo + identity */}
          <div className="flex flex-col items-center text-center animate-fade-in">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-gold/20 blur-2xl scale-110" />
              <div className="relative size-36 rounded-full border border-gold/60 p-[3px] bg-obsidian shadow-[0_0_40px_-10px_rgba(212,175,55,0.5)]">
                <div className="size-full rounded-full border border-gold/30 overflow-hidden bg-onyx">
                  {c.logo_url ? (
                    <img src={c.logo_url} alt={c.business_name} className="size-full object-cover" />
                  ) : (
                    <div className="size-full grid place-items-center font-serif text-5xl text-gold">
                      {c.business_name.charAt(0)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <span className="h-px w-8 bg-gold/40" />
              <span className="text-[9px] uppercase tracking-[0.4em] text-gold/70">Présenté par Kach</span>
              <span className="h-px w-8 bg-gold/40" />
            </div>

            <h1 className="mt-3 font-serif text-4xl sm:text-5xl text-gold tracking-tight leading-tight">{c.business_name}</h1>
            {c.tagline && (
              <p className="mt-3 text-white/70 text-[11px] uppercase tracking-[0.3em] font-medium">{c.tagline}</p>
            )}

            {c.description && (
              <p className="text-sm leading-relaxed text-white/65 italic mt-5 max-w-xs font-serif">
                "{c.description}"
              </p>
            )}
          </div>

          {/* Primary actions */}
          <div className="mt-10 space-y-3 animate-fade-in">
            <div className="grid grid-cols-2 gap-3">
              {c.phone ? (
                <a href={`tel:${c.phone}`} className="group relative overflow-hidden flex items-center justify-center gap-2 py-4 bg-gradient-to-b from-gold to-gold-soft text-obsidian font-semibold text-xs uppercase tracking-[0.2em] rounded">
                  <Phone className="size-4" strokeWidth={2.5} /> Call Now
                </a>
              ) : <div />}
              {c.whatsapp ? (
                <a href={`https://wa.me/${c.whatsapp.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer"
                  className="flex items-center justify-center gap-2 py-4 border border-gold/50 bg-gold/5 text-gold font-semibold text-xs uppercase tracking-[0.2em] hover:bg-gold/10 hover:border-gold/60 rounded">
                  <MessageCircle className="size-4" strokeWidth={2.5} /> WhatsApp
                </a>
              ) : <div />}
            </div>

            {c.maps_url && (
              <a href={c.maps_url} target="_blank" rel="noreferrer"
                className="flex items-center justify-center gap-2 w-full py-4 border border-white/10 bg-white/[0.02] text-white font-medium text-xs uppercase tracking-[0.2em] hover:border-gold/50 rounded">
                <MapPin className="size-4 text-gold" strokeWidth={2} /> View on Google Maps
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
                    className="group relative size-12 grid place-items-center border border-gold/30 bg-gold/[0.03] hover:bg-gold hover:border-gold transition-all hover:scale-110 rounded-full">
                    <Icon className="size-4 text-gold group-hover:text-obsidian transition-colors" strokeWidth={1.75} />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Hours */}
          {c.business_hours && (
            <section className="mt-12 animate-fade-in">
              <SectionHeader label="Business Hours" Icon={Clock} />
              <div className="border border-gold/15 bg-gradient-to-br from-gold/[0.04] to-transparent p-5">
                <pre className="whitespace-pre-wrap font-sans text-sm text-white/85 leading-relaxed">{c.business_hours}</pre>
              </div>
            </section>
          )}

          {/* Address */}
          {c.address && (
            <section className="mt-8 animate-fade-in">
              <SectionHeader label="Address" Icon={MapPin} />
              <p className="text-sm text-white/80 leading-relaxed">{c.address}</p>
            </section>
          )}

          {/* Gallery */}
          {gallery.length > 0 && (
            <section className="mt-12 animate-fade-in">
              <SectionHeader label="Gallery" />
              <div className="grid grid-cols-2 gap-2">
                {gallery.map((src, i) => (
                  <button key={i} onClick={() => setLightbox(src)}
                    className="group relative aspect-square overflow-hidden border border-white/5 hover:border-gold/60 transition-colors">
                    <img src={src} alt="" loading="lazy" width={400} height={400}
                      className="size-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-obsidian/0 group-hover:bg-obsidian/20 transition-colors" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* PDF */}
          {c.pdf_url && (
            <a href={sanitizeUrl(c.pdf_url) as string} target="_blank" rel="noreferrer"
              className="mt-12 flex items-center justify-between py-5 px-5 border border-gold/40 bg-gradient-to-r from-gold/5 to-transparent hover:from-gold/10 transition-all animate-fade-in rounded">
              <span className="text-sm font-medium flex items-center gap-3"><FileText className="size-5 text-gold" /> View Brochure</span>
              <Download className="size-4 text-gold" />
            </a>
          )}

          {/* Save + Share */}
          <div className="mt-12 grid grid-cols-2 gap-3 animate-fade-in">
            <button onClick={saveContact}
              className="flex flex-col items-center justify-center gap-2 py-5 border border-white/10 bg-white/[0.02] hover:border-gold/50 hover:bg-gold/5 transition-all group rounded">
              <UserPlus className="size-5 text-gold" strokeWidth={1.75} />
              <span className="text-[10px] uppercase tracking-[0.25em] text-white/80 group-hover:text-gold">Save Contact</span>
            </button>
            <button onClick={share}
              className="flex flex-col items-center justify-center gap-2 py-5 bg-gradient-to-b from-gold to-gold-soft text-obsidian font-semibold hover:shadow-[0_8px_30px_-8px_rgba(212,175,55,0.6)] transition-colors rounded">
              <Share2 className="size-5" strokeWidth={2} />
              <span className="text-[10px] uppercase tracking-[0.25em]">Share Profile</span>
            </button>
          </div>

          <footer className="mt-16 pt-8 border-t border-gold/10 text-center">
            <div className="flex items-center justify-center gap-3 mb-3">
              <span className="h-px w-6 bg-gold/30" />
              <span className="text-gold/60 font-serif italic text-xs">Kach</span>
              <span className="h-px w-6 bg-gold/30" />
            </div>
            <Link to="/" className="text-[9px] text-white/30 uppercase tracking-[0.35em] hover:text-gold transition-colors">
              Powered by Kach QR Code
            </Link>
          </footer>
        </div>
      </main>

      {/* Lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 bg-obsidian/95 backdrop-blur-sm grid place-items-center p-6 animate-fade-in">
          <button onClick={() => setLightbox(null)}
            className="absolute top-5 right-5 size-10 grid place-items-center border border-gold/40 text-gold hover:bg-gold hover:text-obsidian transition-colors rounded-full">
            <X className="size-4" />
          </button>
          <img src={lightbox} alt="" className="max-h-[85vh] max-w-full object-contain border border-gold/30" />
        </div>
      )}
    </div>
  );
}

function SectionHeader({ label, Icon }: { label: string; Icon?: any }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold/30" />
      <h3 className="text-[10px] uppercase tracking-[0.35em] text-gold/80 flex items-center gap-2">
        {Icon && <Icon className="size-3" />} {label}
      </h3>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold/30" />
    </div>
  );
}

function NotFoundProfile() {
  return (
    <div className="min-h-screen bg-obsidian flex items-center justify-center px-6 text-center">
      <div>
        <p className="text-[10px] uppercase tracking-[0.3em] text-gold/70">404</p>
        <h1 className="font-serif text-4xl text-white mt-2">Profile not found</h1>
        <Link to="/" className="mt-6 inline-block text-xs uppercase tracking-[0.2em] text-gold hover:underline">Return Home</Link>
      </div>
    </div>
  );
}
