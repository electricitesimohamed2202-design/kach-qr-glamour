import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Search, Plus, QrCode, Edit3, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Kach" }] }),
  component: Dashboard,
});

type Client = Tables<"clients">;

function Dashboard() {
  const [clients, setClients] = useState<Client[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.from("clients").select("*").order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setClients(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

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

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-gold/70">Management Console</p>
          <h1 className="font-serif text-4xl text-white mt-1">Clients</h1>
          <p className="text-sm text-white/50 mt-1">{clients.length} profile{clients.length === 1 ? "" : "s"}</p>
        </div>
        <Link to="/clients/new" className="bg-gold text-obsidian px-5 py-3 text-[11px] uppercase tracking-[0.2em] font-semibold hover:bg-gold-soft transition-colors flex items-center gap-2">
          <Plus className="size-3.5" /> New Client
        </Link>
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
              <div className="grid grid-cols-[minmax(0,1fr)_auto] sm:flex sm:items-center gap-4 p-4">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="shrink-0 size-12 rounded-full border border-gold/30 overflow-hidden bg-onyx">
                    {c.logo_url ? <img src={c.logo_url} alt="" className="size-full object-cover" /> : <div className="size-full grid place-items-center text-gold/40 text-[10px]">★</div>}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif text-lg text-white truncate">{c.business_name}</h3>
                    <p className="text-[11px] text-white/40 truncate font-mono">/c/{c.slug}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 sm:ml-auto shrink-0">
                  <Link to="/c/$slug" params={{ slug: c.slug }} className="p-2 text-white/50 hover:text-gold transition-colors" title="View public page">
                    <QrCode className="size-4" />
                  </Link>
                  <Link to="/clients/$id" params={{ id: c.id }} className="p-2 text-white/50 hover:text-gold transition-colors" title="Edit">
                    <Edit3 className="size-4" />
                  </Link>
                  <button onClick={() => remove(c.id, c.business_name)} className="p-2 text-white/50 hover:text-destructive transition-colors" title="Delete">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
