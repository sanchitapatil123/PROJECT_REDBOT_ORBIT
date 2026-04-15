import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, User, Shield, Info, Loader2, Minimize2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { cn } from "@/lib/utils";
import { soundEngine } from "@/utils/soundEngine";
import axios from "axios";

interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  created_at: string;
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
  const { user: currentUser, token } = useAuth();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/chat-realtime/private/${recipient.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        // Client-side 24h filter
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
        setMessages(res.data.filter((m: any) => new Date(m.created_at) > yesterday));
      } catch (err) {
        console.error("Failed to load chat history", err);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchMessages();
  }, [recipient.id, token]);

  useEffect(() => {
    if (!socket) return;
    
    const handleReceive = (data: any) => {
      if (data.senderId === recipient.id || data.recipientId === recipient.id) {
        setMessages(prev => [...prev, {
          id: data.id,
          sender_id: data.senderId,
          recipient_id: data.recipientId,
          content: data.content,
          created_at: new Date().toISOString()
        }]);
        if (data.senderId === recipient.id) soundEngine.playNotification();
      }
    };

    socket.on("receive_message", handleReceive);
    return () => { socket.off("receive_message", handleReceive); };
  }, [socket, recipient.id]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;

    const msgData = {
      senderId: currentUser?.id,
      recipientId: recipient.id,
      content: newMessage,
      type: "text"
    };

    socket.emit("send_message", msgData);
    
    // Optimistic update
    setMessages(prev => [...prev, {
      id: "temp-" + Date.now(),
      sender_id: currentUser!.id,
      recipient_id: recipient.id,
      content: newMessage,
      created_at: new Date().toISOString()
    }]);
    setNewMessage("");
  };

  return (
    <motion.div
      initial={{ y: "100%", opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: "100%", opacity: 0 }}
      className="fixed right-24 bottom-6 z-50 w-80 h-96 bg-card border border-border shadow-2xl rounded-2xl flex flex-col overflow-hidden"
    >
      <div className="p-3 bg-primary text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            {recipient.avatar_url ? <img src={recipient.avatar_url} className="w-full h-full rounded-full" /> : <User className="w-4 h-4" />}
          </div>
          <div>
            <h4 className="text-xs font-bold truncate max-w-[120px]">{recipient.full_name}</h4>
            <div className="flex items-center gap-1">
               <div className={cn("w-1.5 h-1.5 rounded-full", recipient.isOnline ? "bg-green-400" : "bg-white/40")} />
               <span className="text-[9px] uppercase font-bold opacity-80">{recipient.isOnline ? "Active" : "Offline"}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7 text-white hover:bg-white/20" onClick={onClose}>
            <Minimize2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-secondary/10 custom-scrollbar">
        <div className="flex flex-col items-center gap-1 mb-4 opacity-50">
           <Shield className="w-3 h-3" />
           <p className="text-[9px] uppercase font-bold text-center">Messages expire in 24 hours</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin" /></div>
        ) : messages.map((m, i) => (
          <div key={m.id} className={cn("flex", m.sender_id === currentUser?.id ? "justify-end" : "justify-start")}>
            <div className={cn(
              "max-w-[80%] p-2.5 rounded-2xl text-xs",
              m.sender_id === currentUser?.id 
                ? "bg-primary text-white rounded-tr-none shadow-[0_4px_12px_rgba(220,38,38,0.15)]" 
                : "bg-muted text-foreground rounded-tl-none border border-border/50"
            )}>
              {m.content}
              <div className="text-[8px] opacity-60 mt-1 text-right">
                {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}
        <div ref={scrollRef} />
      </div>

      <form onSubmit={sendMessage} className="p-3 border-t border-border flex gap-2 bg-background">
        <Input 
          placeholder="Type message..." 
          className="h-9 text-xs focus-visible:ring-primary"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
        />
        <Button size="icon" className="h-9 w-9 flex-shrink-0" type="submit">
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </motion.div>
  );
};

export default ChatFlyout;
