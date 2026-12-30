"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getConversations, deleteConversation } from "@/lib/api";
import { useChatStore, useUIStore } from "@/stores";
import { timeAgo, truncate } from "@/lib/utils";
import type { Conversation } from "@/types/chat";
import SettingsModal from "./SettingsModal";
import ConversationSidebar from "./shared/ConversationSidebar";

/**
 * Sidebar with conversation list, new chat button, and navigation.
 */
export default function Sidebar() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const { conversationId, clearChat, setConversationId, setMessages } = useChatStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const router = useRouter();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(data);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  const handleNewChat = () => {
    clearChat();
    router.push("/");
  };

  const handleSelectConversation = (conv: Conversation) => {
    setConversationId(conv.id);
    router.push(`/?id=${conv.id}`);
  };

  const handleDelete = async (id: string) => {
    await deleteConversation(id);
    if (conversationId === id) clearChat();
    loadConversations();
  };

  return <><ConversationSidebar open={sidebarOpen} onClose={toggleSidebar} onNew={handleNewChat} rows={conversations.map(c=>({id:c.id,title:truncate(c.title,35),subtitle:timeAgo(c.created_at)}))} active={conversationId} onSelect={id=>{const c=conversations.find(x=>x.id===id);if(c)handleSelectConversation(c);}} onDelete={id=>void handleDelete(id)} footer={<><button onClick={()=>setIsSettingsOpen(true)} className="sidebar-item" style={{width:"100%",marginBottom:4}}>⚙️ Model APIs</button><button onClick={()=>router.push("/admin/agents")} className="sidebar-item" style={{width:"100%",marginBottom:4}}>🧩 Agentes configurados</button><button onClick={()=>router.push("/admin/models")} className="sidebar-item" style={{width:"100%",marginBottom:4}}>🤖 Modelos disponibles</button><div style={{fontSize:12,color:"var(--text-secondary)",padding:"8px 4px"}}>Acceso propietario · Tailscale</div></>}/><SettingsModal isOpen={isSettingsOpen} onClose={()=>setIsSettingsOpen(false)}/></>;
}
