import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, User, Shield, Info, Loader2, Minimize2, Paperclip, CheckCheck, Clock, Zap, Target } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { cn } from "@/lib/utils";
import axios from "axios";
import { toast } from "sonner";
import { API_BASE, SOCKET_URL } from "@/config";

interface Message {
  id: string;
  sender_id: string;
  recipient_id?: string;
  team_id?: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'file';
  attachment_url?: string;
  created_at: string;
  sender_name?: string;
}

const ChatFlyout = ({ 
  recipient, 
  socket, 
  onClose 
}: { 
  recipient: any, 
  socket: any, 
  onClose: () => void 
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user: currentUser, token } = useAuth();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const endpoint = recipient.type === 'team' 
            ? `${API_BASE}/chat-realtime/team/${recipient.id}`
            : `${API_BASE}/chat-realtime/direct/${recipient.id}`;
        
        const res = await axios.get(endpoint, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setMessages(res.data);
      } catch (err) {
        console.error("Failed to load tactical history", err);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchMessages();
  }, [recipient.id, token, recipient.type]);

  useEffect(() => {
    if (!socket) return;
    
    const handleReceive = (data: any) => {
      // Check if message belongs to this chat
      const isCorrectChat = recipient.type === 'team' 
        ? data.teamId === recipient.id
        : (data.senderId === recipient.id || data.recipientId === recipient.id);

      if (isCorrectChat) {
        setMessages(prev => {
            if (prev.find(m => m.id === data.id)) return prev;
            return [...prev, {
                id: data.id,
                sender_id: data.senderId,
                recipient_id: data.recipientId,
                team_id: data.teamId,
                content: data.content,
                type: data.type || 'text',
                attachment_url: data.attachment_url,
                created_at: new Date().toISOString(),
                sender_name: data.senderName
              }];
        });
      }
    };

    socket.on("receive_message", handleReceive);
    return () => { socket.off("receive_message", handleReceive); };
  }, [socket, recipient.id, recipient.type]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;

    const msgData = {
      senderId: currentUser?.id,
      recipientId: recipient.type !== 'team' ? recipient.id : null,
      teamId: recipient.type === 'team' ? recipient.id : null,
      content: newMessage,
      type: "text"
    };

    // Emit via socket for instant delivery
    socket.emit("send_message", msgData);
    
    // Also send via REST to ensure persistence if socket fails or for consistency
    try {
        await axios.post(`${API_BASE}/chat-realtime`, {
            recipient_id: msgData.recipientId,
            team_id: msgData.teamId,
            content: msgData.content,
            type: msgData.type
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
    } catch (err) {
        console.error("Persistence sync failed", err);
    }
    
    setNewMessage("");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !socket) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await axios.post(`${API_BASE}/upload`, formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}` 
        }
      });
      
      const fileUrl = res.data.url;
      const fileType = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'file';

      const msgData = {
        senderId: currentUser?.id,
        recipientId: recipient.type !== 'team' ? recipient.id : null,
        teamId: recipient.type === 'team' ? recipient.id : null,
        content: `Transmitted a ${fileType}: ${file.name}`,
        type: fileType,
        attachment_url: fileUrl
      };

      socket.emit("send_message", msgData);
      
      await axios.post(`${API_BASE}/chat-realtime`, {
            recipient_id: msgData.recipientId,
            team_id: msgData.teamId,
            content: msgData.content,
            type: msgData.type,
            attachment_url: fileUrl
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });

      toast.success("Tactical asset uploaded");
    } catch (err) {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <motion.div
      initial={{ x: "110%", opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: "110%", opacity: 0 }}
      className="fixed right-6 bottom-24 z-50 w-96 h-[600px] bg-white shadow-2xl rounded-[40px] flex flex-col overflow-hidden border border-gray-100 shadow-[0_20px_50px_rgba(0,0,0,0.1)]"
    >
      {/* Tactical Header */}
      <div className="p-6 bg-gradient-to-r from-red-600 to-red-700 text-white flex items-center justify-between border-b border-white/10 relative overflow-hidden group">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 pointer-events-none" />
        <div className="absolute top-0 right-0 w-full h-[1px] bg-white/20 animate-scan" />
        
        <div className="flex items-center gap-4 relative z-10">
          <div className="relative">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center  border border-white/30 shadow-inner group-hover:rotate-6 transition-all duration-500 overflow-hidden">
              {recipient.avatar_url ? (
                <img src={recipient.avatar_url.startsWith('http') ? recipient.avatar_url : `${SOCKET_URL}${recipient.avatar_url}`} className="w-full h-full object-cover" />
              ) : (
                <User className="w-6 h-6" />
              )}
            </div>
            <div className={cn(
                "absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-red-600 ring-2 ring-white/20 shadow-lg", 
                recipient.isOnline ? "bg-green-500 animate-pulse" : "bg-white"
            )} />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-tight truncate max-w-[150px]  leading-tight">{recipient.full_name || recipient.name}</h4>
            <div className="flex items-center gap-1.5 opacity-70">
                <Shield className="w-2.5 h-2.5" />
                <span className="text-[8px] uppercase font-black tracking-[0.2em]">{recipient.type === 'team' ? 'Encrypted Channel' : 'Secured P2P Link'}</span>
            </div>
          </div>
        </div>
        
        <button onClick={onClose} className="p-2.5 hover:bg-white/20 rounded-xl transition-all active:scale-95 relative z-10">
           <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/30 custom-scrollbar relative">
        <div className="flex flex-col items-center gap-2 mb-6 opacity-20">
           <Clock className="w-4 h-4" />
           <p className="text-[8px] font-black uppercase tracking-[0.5em]">Sync established {new Date().toLocaleDateString()}</p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
             <RefreshCw className="w-8 h-8 animate-spin text-red-600 opacity-20" />
             <p className="text-[9px] font-black uppercase tracking-widest text-red-600/50">Intercepting Feed...</p>
          </div>
        ) : messages.map((m, i) => {
          const isMe = m.sender_id === currentUser?.id;
          return (
            <div key={m.id} className={cn("flex flex-col group", isMe ? "items-end" : "items-start")}>
              {recipient.type === 'team' && !isMe && (
                <span className="text-[7px] font-black text-red-600 uppercase tracking-widest mb-1 ml-1 opacity-60 ">{m.sender_name}</span>
              )}
              <div className={cn(
                "max-w-[85%] p-4 rounded-[22px] text-[12px] font-medium leading-relaxed shadow-2xl relative",
                isMe 
                  ? "bg-red-600 text-white rounded-tr-none shadow-red-500/20 border border-red-700" 
                  : "bg-white border border-gray-100 text-gray-900 rounded-tl-none shadow-sm"
              )}>
                {m.type === 'image' && (
                  <img src={m.attachment_url?.startsWith('http') ? m.attachment_url : `${SOCKET_URL}${m.attachment_url}`} className="max-w-full rounded-xl mb-3 border border-white/10 shadow-lg" alt="Tactical Data" />
                )}
                {m.content}
                
                {isMe && (
                   <CheckCheck className="absolute -bottom-1 -left-5 w-3 h-3 text-red-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </div>
              <div className="text-[7px] font-black uppercase tracking-[0.2em] opacity-30 mt-2 px-1 flex items-center gap-1.5">
                <Target className="w-2 h-2" />
                {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>

      {/* Tactical Input Area */}
      <form onSubmit={sendMessage} className="p-6 bg-white border-t border-gray-100 flex gap-3 relative">
        <input type="file" className="hidden" ref={fileInputRef} onChange={handleFileUpload} accept="image/*,video/*,application/pdf" />
        
        <Button 
          type="button"
          variant="ghost" 
          size="icon" 
          className="h-14 w-14 flex-shrink-0 bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-red-600 rounded-2xl border border-white/5 transition-all"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Paperclip className="w-5 h-5" />}
        </Button>
        
        <div className="flex-1 relative group">
            <Input 
              placeholder="Type message..." 
              className="h-14 text-[10px] font-black uppercase tracking-[0.15em] bg-gray-50 border-gray-100 rounded-2xl focus-visible:ring-red-600/30 transition-all placeholder:text-gray-400 shadow-inner text-gray-900"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
            />
            <Zap className="absolute right-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-red-600 opacity-20 pointer-events-none group-focus-within:opacity-100 transition-opacity" />
        </div>

        <Button 
          size="icon" 
          className="h-14 w-14 flex-shrink-0 bg-red-600 hover:bg-red-700 text-white shadow-[0_10px_20px_rgba(220,38,38,0.3)] glow-red rounded-2xl active:scale-90 transition-all" 
          type="submit"
        >
          <Send className="w-5 h-5 ml-1" />
        </Button>
      </form>
    </motion.div>
  );
};

export default ChatFlyout;
