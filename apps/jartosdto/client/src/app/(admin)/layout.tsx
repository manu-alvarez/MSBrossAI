"use client";
import {useEffect,useState} from "react";
import {usePathname} from "next/navigation";
import Link from "next/link";
import {getOwnerStatus} from "@/lib/api";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname=usePathname();
  const [owner,setOwner]=useState(false);
  useEffect(()=>{getOwnerStatus().then(s=>setOwner(s.owner)).catch(()=>setOwner(false));},[]);
  const supported=/\/admin\/(agents|models)\/?$/.test(pathname||"");
  const tabs = [
    { label: "🤖 Models", href: "/admin/models" },
    { label: "🧩 Agents", href: "/admin/agents" },
  ];

  return (
    <div style={{ display: "flex", height: "100vh" }}>
      {/* Admin sidebar */}
      <aside style={{ width: 220, background: "var(--bg-secondary)", borderRight: "1px solid var(--border-subtle)", padding: "20px 10px", display: "flex", flexDirection: "column", gap: 4 }}>
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 14px", marginBottom: 16, textDecoration: "none" }}>
          <span style={{ fontSize: 20 }}>⚡</span>
          <span className="gradient-text" style={{ fontSize: 16, fontWeight: 700 }}>Admin</span>
        </Link>
        {tabs.map(t => (
          <Link key={t.href} href={t.href} className="sidebar-item">{t.label}</Link>
        ))}
        <div style={{ flex: 1 }} />
        <Link href="/" className="sidebar-item">← Back to Chat</Link>
      </aside>

      {/* Content */}
      <main style={{ flex: 1, overflowY: "auto", padding: 32, background: "var(--bg-primary)" }}>
        {owner && supported ? children : <p>{!owner ? "Acceso propietario Tailscale requerido." : "Panel no conectado a un servicio real. Usa Agentes o Modelos para consultar la configuración disponible."}</p>}
      </main>
    </div>
  );
}
