"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getConversations, deleteConversation } from "@/lib/api";
import { useChatStore, useUIStore, useAuthStore } from "@/stores";
import { clearToken } from "@/lib/api";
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
  const { user, logout } = useAuthStore();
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

  const handleLogout = () => {
    clearToken();
    logout();
    router.push("/login");
  };

  return <><ConversationSidebar open={sidebarOpen} onClose={toggleSidebar} onNew={handleNewChat} rows={conversations.map(c=>({id:c.id,title:truncate(c.title,35),subtitle:timeAgo(c.created_at)}))} active={conversationId} onSelect={id=>{const c=conversations.find(x=>x.id===id);if(c)handleSelectConversation(c);}} onDelete={id=>void handleDelete(id)} footer={<><button onClick={()=>setIsSettingsOpen(true)} className="sidebar-item" style={{width:"100%",marginBottom:4}}>⚙️ Model APIs</button>{user?.role==="admin"&&<button onClick={()=>router.push("/admin/dashboard")} className="sidebar-item" style={{width:"100%",marginBottom:4}}>🛡️ Admin Panel</button>}<div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}><span style={{fontSize:13,color:"var(--text-secondary)"}}>{user?.email}</span><button onClick={handleLogout} className="btn-ghost" style={{padding:"4px 10px",fontSize:12}}>Logout</button></div></>}/><SettingsModal isOpen={isSettingsOpen} onClose={()=>setIsSettingsOpen(false)}/></>;
}
