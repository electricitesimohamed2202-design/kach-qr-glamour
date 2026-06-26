import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Search, Plus, QrCode, Edit3, Trash2, ExternalLink, Download, FileText, Users, ScanLine, BarChart3 } from "lucide-react";
import { toast } from "sonner";
import { generateQrDataUrl, downloadDataUrl, downloadQrPdf, buildClientUrl } from "@/lib/qr";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Kach QR Code" }] }),
  component: Dashboard,
});

type Client = Tables<"clients">;

function Dashboard() {
  const [clients, setClients] = useState<Client[]>([]);
  const [scanCounts, setScanCounts] = useState<Record<string, number>>({});
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [qrOpen, setQrOpen] = useState<Client | null>(null);
  const [qrData, setQrData] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.from("clients").select("*").order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setClients(data ?? []);
    // Fetch scan rows (admin can see all). Aggregate client-side; tables stay small for V1.
    const { data: scans } = await supabase.from("qr_scans").select("client_id");
    const counts: Record<string, number> = {};
    (scans ?? []).forEach((s: any) => { counts[s.client_id] = (counts[s.client_id] ?? 0) + 1; });
    setScanCounts(counts);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!qrOpen) { setQrData(null); return; }
    generateQrDataUrl(buildClientUrl(qrOpen.slug)).then(setQrData);
  }, [qrOpen]);

  async function remove(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("clients").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Client deleted");
    load();
  }

  const filtered = clients.filter((c) =>
    !q || c.business_name.toLowerCase().includes(q.toLowerCase()) || c.slug.toLowerCase().includes(q.toLowerCase())
  );

  const totalClients = clients.length;
  const totalQrs = clients.length; // every client has an auto-generated QR
  const totalScans = Object.values(scanCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-gold/70">Management Console</p>
          <h1 className="font-serif text-4xl text-white mt-1">Dashboard</h1>
        </div>
        <Link to="/clients/new" className="bg-gold text-obsidian px-5 py-3 text-[11px] uppercase tracking-[0.2em] font-semibold hover:bg-gold-soft transition-colors flex items-center gap-2 gold-glow">
          <Plus className="size-3.5" /> Add Client
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <StatCard icon={<Users className="size-4" />} label="Total Clients" value={totalClients} />
        <StatCard icon={<ScanLine className="size-4" />} label="Total QR Codes" value={totalQrs} />
        <StatCard icon={<BarChart3 className="size-4" />} label="Total Scans" value={totalScans} />
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-white/30" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients…"
          className="w-full bg-transparent border border-white/10 pl-11 pr-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-gold focus:outline-none transition-colors" />
      </div>

      {loading ? (
        <div className="text-center py-20 text-white/40 text-sm uppercase tracking-[0.2em]">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-white/10">
          <p className="text-white/50 text-sm">{clients.length === 0 ? "No clients yet." : "No matches."}</p>
          {clients.length === 0 && (
            <Link to="/clients/new" className="inline-block mt-4 text-gold text-xs uppercase tracking-[0.2em] hover:underline">
              Create your first client →
            </Link>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((c) => (
            <li key={c.id} className="group border border-white/5 bg-white/[0.02] hover:border-gold/30 transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4">
                <div className="flex min-w-0 items-center gap-4 flex-1">
                  <div className="shrink-0 size-12 rounded-full border border-gold/30 overflow-hidden bg-onyx">
                    {c.logo_url ? <img src={c.logo_url} alt="" className="size-full object-cover" /> : <div className="size-full grid place-items-center text-gold/40 text-[10px]">★</div>}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif text-lg text-white truncate">{c.business_name}</h3>
                    <p className="text-[11px] text-white/40 truncate font-mono">/c/{c.slug}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 sm:ml-auto shrink-0">
                  <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] text-gold/80 border border-gold/20 px-2.5 py-1" title="QR scans">
                    <ScanLine className="size-3" /> {scanCounts[c.id] ?? 0}
                  </span>
                  <IconBtn onClick={() => setQrOpen(c)} title="QR Code"><QrCode className="size-4" /></IconBtn>
                  <IconBtn as={Link} to="/c/$slug" params={{ slug: c.slug }} target="_blank" title="View page"><ExternalLink className="size-4" /></IconBtn>
                  <IconBtn as={Link} to="/clients/$id" params={{ id: c.id }} title="Edit"><Edit3 className="size-4" /></IconBtn>
                  <IconBtn onClick={() => remove(c.id, c.business_name)} title="Delete" danger><Trash2 className="size-4" /></IconBtn>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {qrOpen && (
        <div className="fixed inset-0 z-50 bg-obsidian/85 backdrop-blur-sm grid place-items-center p-4" onClick={() => setQrOpen(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm border border-gold/30 bg-obsidian p-6 space-y-5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-gold/70">QR Code</p>
              <h3 className="font-serif text-xl text-white mt-1">{qrOpen.business_name}</h3>
            </div>
            <div className="p-3 bg-white rounded min-h-[260px] grid place-items-center">
              {qrData ? <img src={qrData} alt="QR" className="w-full" /> : <span className="text-obsidian/40 text-xs">Generating…</span>}
            </div>
            <p className="text-[10px] font-mono text-white/40 break-all">{buildClientUrl(qrOpen.slug)}</p>
            <div className="space-y-2">
              <button disabled={!qrData} onClick={() => qrData && downloadDataUrl(qrData, `${qrOpen.slug}-qr.png`)}
                className="w-full bg-gold text-obsidian py-3 text-[11px] uppercase tracking-[0.2em] font-semibold hover:bg-gold-soft disabled:opacity-40 transition-colors flex items-center justify-center gap-2">
                <Download className="size-3.5" /> Download PNG
              </button>
              <button onClick={() => downloadQrPdf(buildClientUrl(qrOpen.slug), qrOpen.business_name)}
                className="w-full border border-gold/40 text-gold py-3 text-[11px] uppercase tracking-[0.2em] font-semibold hover:bg-gold/10 transition-colors flex items-center justify-center gap-2">
                <FileText className="size-3.5" /> Download PDF
              </button>
              <button onClick={() => setQrOpen(null)} className="w-full text-white/40 hover:text-white text-[10px] uppercase tracking-[0.2em] py-2">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="border border-gold/15 bg-gradient-to-br from-gold/[0.04] to-transparent p-4 sm:p-5">
      <div className="flex items-center gap-2 text-gold/80">
        {icon}
        <span className="text-[10px] uppercase tracking-[0.25em]">{label}</span>
      </div>
      <p className="font-serif text-4xl sm:text-5xl text-white mt-3">{value}</p>
    </div>
  );
}

function IconBtn({ children, danger, as: As = "button", ...rest }: any) {
  return (
    <As {...rest} className={`p-2.5 transition-colors ${danger ? "text-white/50 hover:text-destructive" : "text-white/60 hover:text-gold"}`}>
      {children}
    </As>
  );
}
