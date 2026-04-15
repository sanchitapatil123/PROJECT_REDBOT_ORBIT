import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { Send, Settings, Mic, Trash2, Bot } from "lucide-react";
import axios from "axios";
import io from "socket.io-client";

// Set up Socket connection
const SOCKET_URL = "http://localhost:5000";
let socket: any;

interface ChatMessage {
  id: string;
  role: "user" | "bot";
  message: string;
  created_at?: string;
}

const ChatBotPage = () => {
  const { token, user, profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [localIsTyping, setLocalIsTyping] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    socket = io(SOCKET_URL);
    
    // Connect to room if necessary or just listen globally (backend just emits to all or user)
    // To match our backend requirement, we would ideally only listen to events for this user 
    // but the backend sends 'chat_update' to everyone (or specific). Since we're keeping it simple:
    socket.on("chat_update", (data: any) => {
      if (data.userId === user?.id) {
        setMessages((prev) => [...prev, data]);
        setLocalIsTyping(false);
      }
    });

    socket.on("chat_clear", (data: any) => {
      if (data.userId === user?.id) setMessages([]);
    });

    const fetchHistory = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/chat", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setMessages(res.data);
        scrollToBottom();
      } catch (error) {
        console.error("Failed to load history", error);
      }
    };
    if (token) fetchHistory();

    return () => {
      socket.disconnect();
    };
  }, [token, user?.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: "smooth"
      });
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    // We don't pessimistically add to state if socket sends it, but to prevent lag from self:
    const tempId = Date.now().toString();
    const newMsg: ChatMessage = { id: tempId, role: "user", message: input };
    setMessages((prev) => [...prev, newMsg]);
    setLocalIsTyping(true);
    setInput("");

    try {
      await axios.post(
        "http://localhost:5000/api/chat/send",
        { message: input },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      setLocalIsTyping(false);
      console.error("Failed to send message", err);
    }
  };

  const clearChat = async () => {
    try {
      await axios.delete("http://localhost:5000/api/chat/clear", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessages([]);
    } catch (err) {
      console.error("Failed to clear chat", err);
    }
  };

  return (
    <div className="flex flex-1 w-full flex-col bg-background rounded-2xl overflow-hidden glass-strong shadow-lg border border-sidebar-border">
      {/* Header */}
      <div className="p-4 bg-white/50 backdrop-blur-md border-b flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center relative">
            <Bot className="w-6 h-6 text-primary" />
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" title="Online" />
          </div>
          <div>
            <h2 className="font-bold text-foreground">RedBot AI Assistant</h2>
            <p className="text-xs text-muted-foreground">Always here to help</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={clearChat} className="p-2 text-muted-foreground hover:text-destructive transition-colors rounded-full hover:bg-black/5">
            <Trash2 className="w-5 h-5" />
          </button>
          <button className="p-2 text-muted-foreground hover:text-primary transition-colors rounded-full hover:bg-black/5">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Chat Area */}
      <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg, idx) => {
          // hide duplicate temp socket messages
          if (idx > 0 && msg.id === messages[idx-1].id) return null;
          
          const isBot = msg.role === "bot";
          return (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={msg.id + idx}
              className={`flex ${isBot ? "justify-start" : "justify-end"}`}
            >
              <div
                className={`max-w-[75%] px-4 py-3 rounded-2xl shadow-sm ${
                  isBot 
                    ? "bg-white text-gray-900 border border-gray-100 rounded-tl-sm"
                    : "bg-red-600 text-white rounded-tr-sm"
                }`}
              >
                {/* Parse Markdown-like simple bold text for response formatted natively */}
                <p className="whitespace-pre-wrap text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: msg.message.replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>') }} />
              </div>
            </motion.div>
          );
        })}
        
        {localIsTyping && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
            <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-sm shadow-sm border border-gray-100 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce delay-75" />
              <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce delay-150" />
            </div>
          </motion.div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white/50 border-t backdrop-blur-md">
        <form onSubmit={handleSend} className="flex flex-col gap-2 relative">
          <div className="flex items-center gap-2">
            <button type="button" className="p-3 text-muted-foreground hover:text-primary hover:bg-red-50 rounded-full transition-colors flex-shrink-0">
              <Mic className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me about your attendance, tasks, or anything else..."
              className="flex-1 bg-gray-50 border border-gray-200 focus:border-red-300 focus:ring-4 focus:ring-red-100 rounded-full px-5 py-3 text-sm outline-none transition-all shadow-inner"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="p-3 bg-red-600 text-white rounded-full hover:bg-red-700 disabled:opacity-50 disabled:hover:bg-red-600 transition-colors shadow-md flex-shrink-0"
            >
              <Send className="w-5 h-5 ml-1" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChatBotPage;
