"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getOwnerStatus } from "@/lib/api";

export default function LoginPage() {
  const [message,setMessage]=useState("");
  const router=useRouter();
  const connect=async()=>{setMessage("Comprobando…");try {const s=await getOwnerStatus();if(!s.owner)throw new Error();router.push("/");}catch{setMessage("Conecta mediante el acceso privado Tailscale autorizado. No hay PIN ni registro público.");}};
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:20,background:"var(--bg-primary)"}}><div className="glass-card" style={{width:"min(420px,100%)",padding:40,textAlign:"center"}}><h1 className="gradient-text">⚡ JartosDTo</h1><p>Acceso propietario privado</p><button className="btn-primary" onClick={connect}>Comprobar acceso</button><p role="status">{message}</p></div></main>;
}
