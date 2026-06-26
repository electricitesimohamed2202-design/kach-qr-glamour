import { createFileRoute, Outlet, redirect, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { LogOut, LayoutDashboard, Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (!roleRow) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AdminLayout,
});

function AdminLayout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-obsidian text-white">
      <header className="border-b border-white/5 sticky top-0 z-50 bg-obsidian/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="font-serif text-2xl text-gold">Kach QR Code</Link>
          <nav className="hidden sm:flex items-center gap-6">
            <Link to="/dashboard" className={`text-[11px] uppercase tracking-[0.2em] transition-colors flex items-center gap-2 ${pathname === "/dashboard" ? "text-gold" : "text-white/60 hover:text-white"}`}>
              <LayoutDashboard className="size-3.5" /> Clients
            </Link>
            <Link to="/clients/new" className={`text-[11px] uppercase tracking-[0.2em] transition-colors flex items-center gap-2 ${pathname === "/clients/new" ? "text-gold" : "text-white/60 hover:text-white"}`}>
              <Plus className="size-3.5" /> Add Client
            </Link>
          </nav>
          <button onClick={signOut} className="text-[10px] uppercase tracking-[0.2em] text-white/50 hover:text-gold flex items-center gap-2">
            <LogOut className="size-3.5" /> Sign out
          </button>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-6 py-8 pb-24">
        <Outlet />
      </main>
    </div>
  );
}
