import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import {
  Phone, MessageCircle, Globe, Instagram, Facebook, Youtube, Send,
  MapPin, Clock, FileText, Share2, UserPlus, ExternalLink, Music2,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/c/$slug")({
  head: () => ({ meta: [{ title: "Profile — Kach QR Code" }] }),
  component: ClientPage,
});

function ClientPage() {
  const { slug } = Route.useParams();
  const [c, setC] = useState<Tables<"clients"> | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("clients").select("*").eq("slug", slug).maybeSingle();
      if (!data) setMissing(true);
      else {
        setC(data);
        // Log scan (fire-and-forget, anon insert)
        supabase.from("qr_scans").insert({
          client_id: data.id,
          user_agent: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 500) : null,
          referrer: typeof document !== "undefined" ? document.referrer.slice(0, 500) || null : null,
        }).then(() => {});
      }
      setLoading(false);
    })();
  }, [slug]);

  if (loading) return <div className="min-h-screen bg-obsidian grid place-items-center text-white/40 uppercase tracking-[0.3em] text-xs">Loading</div>;
  if (missing || !c) return <NotFoundProfile />;

  const publicUrl = typeof window !== "undefined" ? window.location.href : "";

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try { await navigator.share({ title: c!.business_name, url: publicUrl }); } catch {}
    } else {
      await navigator.clipboard.writeText(publicUrl);
      toast.success("Link copied");
    }
  }

  function saveContact() {
    if (!c) return;
    const vcard = [
      "BEGIN:VCARD", "VERSION:3.0",
      `FN:${c.business_name}`,
      c.tagline ? `TITLE:${c.tagline}` : "",
      c.phone ? `TEL;TYPE=CELL:${c.phone}` : "",
      c.email ? `EMAIL:${c.email}` : "",
      c.website ? `URL:${c.website}` : "",
      c.address ? `ADR:;;${c.address};;;;` : "",
      "END:VCARD",
    ].filter(Boolean).join("\n");
    const blob = new Blob([vcard], { type: "text/vcard" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${c.business_name}.vcf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const socials: Array<{ key: keyof Tables<"clients">; label: string; icon: any }> = [
    { key: "instagram", label: "Instagram", icon: Instagram },
    { key: "facebook", label: "Facebook", icon: Facebook },
    { key: "tiktok", label: "TikTok", icon: Music2 },
    { key: "youtube", label: "YouTube", icon: Youtube },
    { key: "telegram", label: "Telegram", icon: Send },
    { key: "website", label: "Website", icon: Globe },
    { key: "maps_url", label: "Find Us", icon: MapPin },
  ];

  return (
    <div className="min-h-screen bg-obsidian text-white">
      <div className="fixed top-[-10%] right-[-10%] w-[60%] h-[40%] bg-gold/5 blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-5%] left-[-5%] w-[50%] h-[30%] bg-gold/5 blur-[100px] pointer-events-none" />

      <main className="relative max-w-md mx-auto pb-16">
        <header className="relative h-56 overflow-hidden">
          {c.cover_url && <img src={c.cover_url} alt="" className="absolute inset-0 size-full object-cover opacity-60" />}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-obsidian/60 to-obsidian" />
        </header>

        <div className="px-6 -mt-16 relative">
          <div className="flex flex-col items-center text-center">
            <div className="size-28 rounded-full border-2 border-gold p-1 bg-obsidian overflow-hidden">
              {c.logo_url ? (
                <img src={c.logo_url} alt={c.business_name} className="size-full rounded-full object-cover" />
              ) : (
                <div className="size-full rounded-full grid place-items-center bg-onyx font-serif text-3xl text-gold">
                  {c.business_name.charAt(0)}
                </div>
              )}
            </div>
            <h1 className="mt-4 font-serif text-3xl text-gold tracking-tight">{c.business_name}</h1>
            {c.tagline && <p className="text-white/60 text-[10px] uppercase tracking-[0.25em] font-medium mt-2">{c.tagline}</p>}
          </div>

          {c.description && (
            <p className="text-center text-sm leading-relaxed text-white/70 italic mt-6 max-w-xs mx-auto">
              {c.description}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 mt-8">
            {c.phone ? (
              <a href={`tel:${c.phone}`} className="flex items-center justify-center gap-2 py-4 bg-gold text-obsidian font-semibold text-xs uppercase tracking-[0.2em] hover:bg-gold-soft transition-colors">
                <Phone className="size-3.5" /> Call
              </a>
            ) : <div />}
            {c.whatsapp ? (
              <a href={`https://wa.me/${c.whatsapp.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer"
                className="flex items-center justify-center gap-2 py-4 border border-gold/40 bg-gold/5 text-gold font-semibold text-xs uppercase tracking-[0.2em] hover:bg-gold/10 transition-colors">
                <MessageCircle className="size-3.5" /> WhatsApp
              </a>
            ) : <div />}
          </div>

          <button onClick={saveContact}
            className="w-full mt-3 py-4 border border-white/10 flex items-center justify-between px-6 hover:bg-white/5 transition-colors">
            <span className="text-sm font-medium flex items-center gap-2"><UserPlus className="size-4 text-gold" /> Save Contact</span>
            <span className="text-gold text-xl leading-none">+</span>
          </button>

          {socials.some((s) => c[s.key]) && (
            <section className="mt-10">
              <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-3">Digital Presence</h3>
              <div className="divide-y divide-white/5 border-y border-white/5">
                {socials.map((s) => {
                  const v = c[s.key] as string | null;
                  if (!v) return null;
                  return (
                    <a key={s.label} href={v} target="_blank" rel="noreferrer"
                      className="group flex items-center justify-between py-4 hover:text-gold transition-colors">
                      <span className="text-sm text-white/90 group-hover:text-gold flex items-center gap-3">
                        <s.icon className="size-4 text-gold" strokeWidth={1.5} /> {s.label}
                      </span>
                      <ExternalLink className="size-3 text-gold/40 group-hover:text-gold" />
                    </a>
                  );
                })}
              </div>
            </section>
          )}

          {c.business_hours && (
            <section className="mt-10">
              <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-3 flex items-center gap-2">
                <Clock className="size-3 text-gold" /> Hours
              </h3>
              <pre className="whitespace-pre-wrap font-sans text-sm text-white/80 leading-relaxed border-l-2 border-gold/40 pl-4">{c.business_hours}</pre>
            </section>
          )}

          {c.address && (
            <section className="mt-8">
              <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-3 flex items-center gap-2">
                <MapPin className="size-3 text-gold" /> Address
              </h3>
              <p className="text-sm text-white/80">{c.address}</p>
            </section>
          )}

          {Array.isArray(c.gallery) && c.gallery.length > 0 && (
            <section className="mt-10">
              <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-3">Gallery</h3>
              <div className="grid grid-cols-2 gap-2">
                {(c.gallery as string[]).map((src, i) => (
                  <img key={i} src={src} alt="" className="aspect-square object-cover w-full" />
                ))}
              </div>
            </section>
          )}

          {c.pdf_url && (
            <a href={c.pdf_url} target="_blank" rel="noreferrer"
              className="mt-10 flex items-center justify-between py-4 px-5 border border-gold/30 hover:bg-gold/5 transition-colors">
              <span className="text-sm font-medium flex items-center gap-3"><FileText className="size-4 text-gold" /> View Document</span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-gold">Open PDF</span>
            </a>
          )}

          <button onClick={share}
            className="w-full mt-10 py-4 bg-gold text-obsidian font-semibold text-xs uppercase tracking-[0.25em] hover:bg-gold-soft transition-colors flex items-center justify-center gap-2 gold-glow">
            <Share2 className="size-3.5" /> Share Profile
          </button>

          <footer className="mt-14 pt-8 border-t border-white/5 text-center">
            <Link to="/" className="text-[10px] text-white/30 uppercase tracking-[0.3em] hover:text-gold transition-colors">
              Powered by Kach QR Code
            </Link>
          </footer>
        </div>
      </main>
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
