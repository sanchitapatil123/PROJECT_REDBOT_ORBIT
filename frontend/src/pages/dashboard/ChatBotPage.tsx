import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { Send, Settings, Mic, Trash2, Globe, ShieldCheck, Zap, Cpu, RefreshCw, Layers, Terminal, Activity, Database, Radar } from "lucide-react";
import axios from "axios";
import io from "socket.io-client";
import { API_BASE, SOCKET_URL } from "@/config";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface ChatMessage {
  id: string;
  role: "user" | "bot";
  message: string;
  created_at?: string;
}

const ChatBotPage = () => {
  const { token, user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [localIsTyping, setLocalIsTyping] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<any>(null);

  useEffect(() => {
    socketRef.current = io(SOCKET_URL);
    
    socketRef.current.on("connect", () => {
      console.log("[SOCKET] Neural Link Established");
    });

    socketRef.current.on("chat_update", (data: any) => {
      if (data.userId === user?.id) {
        setMessages((prev) => {
          if (prev.find(m => m.id === data.id)) return prev;
          return [...prev, data];
        });
        setLocalIsTyping(false);
      }
    });

    socketRef.current.on("chat_clear", (data: any) => {
      if (data.userId === user?.id) setMessages([]);
    });

    const fetchHistory = async () => {
      try {
        const res = await axios.get(`${API_BASE}/chat`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setMessages(res.data.map((m: any) => ({
          id: m.id,
          role: m.role,
          message: m.message,
          created_at: m.created_at
        })));
      } catch (err) {
        console.error("Neural history sync failed");
      }
    };
    if (token) fetchHistory();

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [token, user?.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, localIsTyping]);

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: "smooth"
      });
    }
  };

  const handleSend = async (e: React.FormEvent | string) => {
    const textToSend = typeof e === 'string' ? e : input;
    if (typeof e !== 'string') e.preventDefault();
    if (!textToSend.trim()) return;

    setLocalIsTyping(true);
    if (typeof e !== 'string') setInput("");

    try {
      await axios.post(
        `${API_BASE}/chat/send`,
        { message: textToSend },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      setLocalIsTyping(false);
      console.error("Failed to execute protocol", err);
    }
  };

  const quickCommands = [
    { label: "TASK_REPORT", icon: <Activity className="w-3 h-3" /> },
    { label: "TELEMETRY_SYNC", icon: <RefreshCw className="w-3 h-3" /> },
    { label: "STATUS_CHECK", icon: <Database className="w-3 h-3" /> },
    { label: "KNOWLEDGE_SYNC", icon: <Radar className="w-3 h-3" /> },
  ];

  return (
    <div className="flex-1 flex flex-col p-2 lg:p-4 bg-transparent overflow-hidden font-outfit">
      <div className="flex flex-1 w-full max-h-[calc(100vh-90px)] h-full flex-col relative overflow-hidden bg-white dark:bg-[#000000] rounded-[40px] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.15)] border border-gray-100 dark:border-white/5">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-red-600/5 blur-[120px] -z-20 rounded-full animate-pulse" />

        {/* Strategic Header */}
        <div className="bg-card/50 backdrop-blur-md p-8 border-b border-border flex items-center justify-between shadow-sm relative overflow-hidden group flex-shrink-0">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-red-600/50 to-transparent animate-scan" />
          
          <div className="flex items-center gap-8">
            <div className="relative group/bot">
              <div className="w-16 h-16 rounded-2xl bg-red-600 flex items-center justify-center shadow-xl shadow-red-500/30 border border-white/10 transition-all duration-500 group-hover/bot:rotate-12">
                <Terminal className="w-8 h-8 text-white" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-lg bg-neutral-900 border border-white/10 flex items-center justify-center">
                <Zap className="w-3 h-3 text-red-600 animate-pulse" />
              </div>
            </div>
            
            <div>
              <div className="flex items-center gap-3 mb-1">
                 <h2 className="text-3xl font-black text-foreground uppercase tracking-tighter leading-none">
                   Strategic <span className="text-red-600">Command</span> Hub
                 </h2>
                 <div className="w-2 h-2 rounded-full bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse" />
              </div>
              <div className="flex items-center gap-3 text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">
                 <span className="flex items-center gap-1.5"><ShieldCheck className="w-3 h-3" /> Direct Telemetry</span>
                 <div className="w-1.5 h-1.5 rounded-full bg-foreground/10" />
                 <span className="flex items-center gap-1.5"><Layers className="w-3 h-3" /> OPERATIONAL v5.0.0</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end mr-6">
               <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-50 mb-1">Local Engine Status</span>
               <span className="text-sm font-black text-red-600 uppercase tracking-tighter">Peak Performance</span>
            </div>
            <button 
              onClick={() => setMessages([])} 
              title="Purge Protocol Logs"
              className="w-12 h-12 flex items-center justify-center text-muted-foreground hover:text-red-600 transition-all rounded-2xl hover:bg-red-600/5 border border-transparent hover:border-border"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Command Stream */}
        <div 
          ref={chatContainerRef} 
          className="flex-1 min-h-0 overflow-y-auto p-8 space-y-8 bg-transparent custom-scrollbar relative z-0 h-full"
        >
          {messages.length === 0 && (
             <div className="h-full flex flex-col items-center justify-center opacity-10 grayscale hover:grayscale-0 transition-all duration-700">
                <Radar className="w-40 h-40 text-red-600 animate-pulse mb-8" />
                <p className="text-[12px] font-black tracking-[0.8em] uppercase">Awaiting Operational Command</p>
             </div>
          )}

          <AnimatePresence>
            {messages.map((msg, idx) => {
              const isBot = msg.role === "bot";
              return (
                <motion.div
                  initial={{ opacity: 0, x: isBot ? -20 : 20, scale: 0.95 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  key={msg.id + idx}
                  className={cn("flex w-full", isBot ? "justify-start" : "justify-end")}
                >
                  <div className={cn(
                    "max-w-[85%] sm:max-w-[70%] p-6 rounded-[30px] shadow-2xl relative group/msg transition-all",
                    isBot 
                      ? "bg-card border border-border rounded-tl-sm text-foreground shadow-black/10"
                      : "bg-red-600 text-white rounded-tr-sm shadow-xl shadow-red-500/20 border border-white/10"
                  )}>
                    {isBot && (
                      <div className="absolute -top-3 -left-3 w-10 h-10 rounded-2xl bg-neutral-900 border border-white/10 flex items-center justify-center shadow-xl">
                        <Cpu className="w-5 h-5 text-red-600" />
                      </div>
                    )}
                    
                    <div className="space-y-3">
                      <p 
                        className="whitespace-pre-wrap text-[14px] leading-relaxed font-medium tracking-tight" 
                        dangerouslySetInnerHTML={{ 
                          __html: msg.message
                            .replace(/\[(.*?)\]/g, '<span class="text-red-500 font-black tracking-tighter uppercase px-1">$1</span>')
                            .replace(/\*\*(.*?)\*\*/g, '<strong class="font-black text-red-600 uppercase tracking-tighter">$1</strong>')
                            .replace(/- (.*?)\n/g, '<div class="flex items-start gap-2 mt-2"><div class="w-2 h-2 rounded-full bg-red-600 mt-2 shrink-0 shadow-[0_0_5px_rgba(220,38,38,0.5)]"></div><span class="text-[13px]">$1</span></div>')
                        }} 
                      />
                    </div>
                    
                    <span className="absolute bottom-2 right-4 text-[8px] font-black uppercase tracking-widest opacity-20 group-hover/msg:opacity-60 transition-opacity">
                      MARK: {new Date(msg.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          
          {localIsTyping && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
              <div className="bg-card px-8 py-5 rounded-[24px] rounded-tl-sm border border-border flex items-center gap-4 shadow-xl">
                <RefreshCw className="w-5 h-5 text-red-600 animate-spin-slow" />
                <p className="text-[11px] font-black text-red-600 uppercase tracking-[0.2em] animate-pulse">Syncing Telemetry...</p>
              </div>
            </motion.div>
          )}
        </div>

        {/* Command Input Area */}
        <div className="shrink-0 p-8 bg-card border-t border-border flex flex-col items-center">
          <div className="flex flex-wrap justify-center gap-3 mb-8 w-full">
              {quickCommands.map((cmd) => (
                 <button 
                    key={cmd.label}
                    onClick={() => handleSend(cmd.label)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-muted border border-border hover:border-red-600/50 hover:bg-red-600/10 transition-all group shrink-0"
                 >
                    <span className="text-muted-foreground group-hover:text-red-600 transition-colors">{cmd.icon}</span>
                    <span className="text-[10px] font-black text-muted-foreground group-hover:text-foreground uppercase tracking-[0.1em]">{cmd.label}</span>
                 </button>
              ))}
          </div>

          <form onSubmit={handleSend} className="flex flex-col gap-4 relative w-full max-w-5xl mx-auto">
            <div className="flex items-stretch gap-4">
              <button 
                  type="button" 
                  className="w-16 h-16 rounded-[24px] bg-muted border border-border text-muted-foreground hover:text-red-600 hover:bg-red-600/5 transition-all flex items-center justify-center group"
              >
                <Mic className="w-6 h-6 group-hover:scale-110 transition-transform" />
              </button>
              <div className="flex-1 relative group">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Enter Strategic Protocol..."
                    className="w-full h-16 bg-muted border border-border focus:border-red-600/50 focus:ring-4 focus:ring-red-600/10 rounded-[24px] px-8 text-[15px] font-bold outline-none transition-all placeholder:text-muted-foreground/40 text-foreground shadow-inner"
                  />
                  <div className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-2 opacity-20 group-focus-within:opacity-100 transition-opacity font-black text-[9px] text-red-600 uppercase tracking-widest">
                      LOCAL_ENGINE_READY
                  </div>
              </div>
              <button
                type="submit"
                disabled={!input.trim()}
                className="w-16 h-16 rounded-[24px] bg-red-600 text-white flex items-center justify-center hover:bg-red-700 disabled:opacity-30 disabled:hover:bg-red-600 transition-all shadow-xl shadow-red-500/20 active:scale-95 group"
              >
                <Send className="w-6 h-6 ml-1 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatBotPage;
