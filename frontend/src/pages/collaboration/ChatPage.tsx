import React, { useState, useReducer, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Send, Paperclip, Image as ImageIcon, Mic, 
    Search, ChevronRight, MoreHorizontal,
    Phone, Video, Smile, Plus, X,
    Zap, MessageCircle, Boxes, Bell, Settings,
    Info, PlaySquare, Shield, CheckCircle2
} from 'lucide-react';
import { 
    User, Message, initialMessages, 
    messagesReducer 
} from '@/store/TeamsReducers';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { API_BASE, SOCKET_URL } from '@/config';
import { io, Socket } from 'socket.io-client';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// Config removed as it is now in config.ts

const EMOJIS = ["😀", "😂", "🥰", "😍", "🤩", "🤔", "🫡", "👍", "🔥", "🚀", "✨", "💯", "✅", "❌", "⚠️", "🚨", "🎯", "🛡️", "💼", "⚙️"];

const ChatPage = () => {
    const { user: authUser, role: authRole, profile: authProfile, token } = useAuth();
    const [messagesState, dispatchMessages] = useReducer(messagesReducer, initialMessages);
    
    // View Management
    const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
    const [showProfile, setShowProfile] = useState(true);
    
    // Data State
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
    
    // UI State
    const [messageInput, setMessageInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [socket, setSocket] = useState<Socket | null>(null);
    const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
    const audioChunks = useRef<Blob[]>([]);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Colors & Accents
    const PRIMARY_COLOR = "#DC2626"; // RedBot Red
    const roleColors: any = { 
        admin: '#DC2626', 
        team_leader: '#EF4444', 
        senior: '#F87171', 
        junior: '#FCA5A5', 
        intern: '#FECACA' 
    };

    const currentUser: User = {
        id: authUser?.id || 'demo',
        name: authProfile?.full_name || 'User',
        initials: (authProfile?.full_name || 'U').charAt(0).toUpperCase(),
        role: (authRole as any) || 'junior',
        color: PRIMARY_COLOR,
        online: true
    };

    // Auto-scroll logic
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messagesState, selectedChatId]);

    // Fetch Users
    useEffect(() => {
        const fetchInitialData = async () => {
            if (!token) return;
            try {
                const usersRes = await fetch(`${API_BASE}/settings/profiles`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const usersData = await usersRes.json();
                if (Array.isArray(usersData)) {
                    setAllUsers(usersData.map((u: any) => ({
                        id: String(u.user_id),
                        name: u.full_name,
                        initials: u.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase(),
                        role: u.role,
                        color: roleColors[u.role] || '#666',
                        online: false,
                        email: u.email || `${u.full_name.toLowerCase().replace(' ', '.')}@redbot.io`,
                        phone: u.phone || '+1 (555) 000-0000',
                        department: u.department || 'Engineering'
                    })));
                }
            } catch (err) { console.error('Data sync failed', err); }
        };
        fetchInitialData();
    }, [token]);

    // Socket Setup
    useEffect(() => {
        const newSocket = io(SOCKET_URL);
        setSocket(newSocket);

        if (authUser?.id) {
            newSocket.emit('register', authUser.id);
        }

        newSocket.on('online_users', (users) => setOnlineUsers(users));
        
        newSocket.on('receive_message', (data) => {
            if (data.teamId) return;
            const chatKey = String(data.senderId === authUser?.id ? data.recipientId : data.senderId);
            dispatchMessages({ 
                type: 'ADD_MESSAGE', 
                chatId: chatKey, 
                message: {
                    ...data,
                    id: String(data.id),
                    senderId: String(data.senderId),
                    recipientId: String(data.recipientId),
                    createdAt: new Date(data.createdAt).getTime(),
                    saved: data.is_saved === 1,
                    type: data.type || 'text',
                    attachment: data.attachment
                } 
            });
        });

        return () => { newSocket.close(); };
    }, [authUser]);

    // Fetch History
    useEffect(() => {
        if (!selectedChatId || !token) return;
        const fetchHistory = async () => {
            try {
                const res = await fetch(`${API_BASE}/chat-realtime/direct/${selectedChatId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (Array.isArray(data)) {
                    const formatted = data.map((m: any) => ({
                        id: m.id,
                        senderId: m.sender_id,
                        senderName: m.senderName,
                        senderAvatar: m.senderAvatar,
                        recipientId: m.recipient_id,
                        content: m.content,
                        createdAt: new Date(m.created_at).getTime(),
                        saved: m.is_saved === 1,
                        type: m.type || 'text',
                        attachment: m.attachment_url ? { name: m.attachment_name || 'File', url: m.attachment_url.startsWith('http') ? m.attachment_url : `${API_BASE}${m.attachment_url}` } : undefined
                    }));
                    dispatchMessages({ type: 'SET_MESSAGES', chatId: selectedChatId, messages: formatted });
                }
            } catch (err) { console.error('History sync failed', err); }
        };
        fetchHistory();
    }, [selectedChatId, token]);

    const handleSendMessage = () => {
        if (!messageInput.trim() || !selectedChatId || !socket) return;
        const msg: any = {
            senderId: currentUser.id,
            recipientId: selectedChatId,
            content: messageInput,
            type: 'text'
        };
        const tempId = `temp-${Date.now()}`;
        dispatchMessages({ 
            type: 'ADD_MESSAGE', 
            chatId: selectedChatId, 
            message: { ...msg, id: tempId, createdAt: Date.now(), saved: false, senderName: currentUser.name } 
        });
        socket.emit('send_message', msg);
        setMessageInput("");
    };

    const handleFileUpload = async (file: File, type: 'image' | 'video' | 'file' | 'audio') => {
        if (!file || !selectedChatId || !socket) return;
        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);
        try {
            const res = await fetch(`${API_BASE}/upload`, {
                method: "POST",
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
            const data = await res.json();
            if (data.url) {
                const msg: any = {
                    senderId: currentUser.id,
                    recipientId: selectedChatId,
                    content: type === 'audio' ? 'Voice Message' : `Shared ${type}: ${file.name}`,
                    type: type,
                    attachment: { name: file.name, url: data.url }
                };
                dispatchMessages({ 
                    type: 'ADD_MESSAGE', 
                    chatId: selectedChatId, 
                    message: { ...msg, id: Date.now().toString(), createdAt: Date.now(), saved: false, senderName: currentUser.name } 
                });
                socket.emit('send_message', msg);
                toast.success(`${type.toUpperCase()} Sent`);
            }
        } catch (err) { toast.error("Upload failed"); } finally { setIsUploading(false); }
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            audioChunks.current = [];
            recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunks.current.push(e.data); };
            recorder.onstop = () => {
                const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
                const audioFile = new File([audioBlob], `voice_${Date.now()}.webm`, { type: 'audio/webm' });
                handleFileUpload(audioFile, 'audio');
                stream.getTracks().forEach(track => track.stop());
            };
            recorder.start();
            setMediaRecorder(recorder);
            setIsRecording(true);
        } catch (err) { toast.error("Microphone access denied"); }
    };

    const stopRecording = () => { if (mediaRecorder) { mediaRecorder.stop(); setIsRecording(false); setMediaRecorder(null); } };
    const addEmoji = (emoji: string) => { setMessageInput(prev => prev + emoji); };

    const filteredUsers = allUsers.filter(u => 
        u.id !== currentUser.id && 
        u.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const selectedTarget = allUsers.find(u => u.id === selectedChatId);

    return (
        <div className="flex-1 flex flex-col w-full h-full bg-white dark:bg-black overflow-hidden font-outfit">
            <div className="flex flex-1 min-h-0 w-full overflow-hidden">
                
                {/* 1. Chat List Pane */}
                <aside className="w-[320px] lg:w-[380px] flex-shrink-0 bg-white dark:bg-black border-r border-slate-200 dark:border-white/10 flex flex-col z-10">
                    <div className="p-6 pb-4">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Messages</h2>
                            <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"><Search className="w-5 h-5 text-slate-400" /></Button>
                        </div>
                        <div className="relative group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-red-600 transition-colors" />
                            <Input 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search personnel..." 
                                className="pl-11 bg-slate-50 dark:bg-zinc-900 border-none h-12 text-sm font-medium rounded-2xl focus-visible:ring-2 focus-visible:ring-red-600/20"
                            />
                        </div>
                    </div>

                    <ScrollArea className="flex-1">
                        <div className="px-3 pb-6 space-y-1">
                            <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Recent Chats</div>
                            {filteredUsers.map((item) => (
                                <button 
                                    key={item.id}
                                    onClick={() => setSelectedChatId(item.id)}
                                    className={cn(
                                        "w-full flex items-center gap-4 p-4 rounded-2xl text-left transition-all relative group",
                                        selectedChatId === item.id 
                                            ? "bg-red-50 dark:bg-red-600/10" 
                                            : "hover:bg-slate-50 dark:hover:bg-white/5"
                                    )}
                                >
                                    <div className="relative flex-shrink-0">
                                        <Avatar className="w-14 h-14 border-2 border-white dark:border-black shadow-md">
                                            <div className="w-full h-full flex items-center justify-center text-white font-bold text-lg" style={{ backgroundColor: item.color }}>
                                                {item.initials}
                                            </div>
                                        </Avatar>
                                        {onlineUsers.includes(String(item.id)) && (
                                            <div className="absolute bottom-0.5 right-0.5 w-4 h-4 bg-red-600 border-2 border-white dark:border-black rounded-full shadow-sm" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-1">
                                            <h4 className={cn("text-[15px] font-bold truncate", selectedChatId === item.id ? "text-red-700 dark:text-red-400" : "text-slate-800 dark:text-slate-200")}>{item.name}</h4>
                                            <span className="text-[10px] font-medium text-slate-400">9:28 AM</span>
                                        </div>
                                        <p className="text-[12px] text-slate-400 font-medium truncate italic leading-tight">
                                            {item.role} • {item.department}
                                        </p>
                                    </div>
                                    {selectedChatId === item.id && (
                                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-red-600 rounded-r-full shadow-[2px_0_10px_rgba(220,38,38,0.5)]" />
                                    )}
                                </button>
                            ))}
                        </div>
                    </ScrollArea>
                </aside>

                {/* 3. Main Chat Area */}
                <main className="flex-1 flex flex-col min-w-0 bg-white dark:bg-black relative overflow-hidden shadow-2xl z-0">
                    {selectedChatId ? (
                        <>
                            {/* Chat Header */}
                            <header className="h-20 flex-shrink-0 flex items-center justify-between px-8 border-b border-slate-100 dark:border-zinc-800 bg-white/80 dark:bg-black/80 backdrop-blur-xl z-10">
                                <div className="flex items-center gap-4">
                                    <div className="relative">
                                        <Avatar className="w-12 h-12 shadow-lg border border-slate-100 dark:border-zinc-800">
                                            <div className="w-full h-full flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: selectedTarget?.color }}>
                                                {selectedTarget?.initials}
                                            </div>
                                        </Avatar>
                                        {onlineUsers.includes(String(selectedChatId)) && (
                                            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-red-600 border-2 border-white dark:border-black rounded-full" />
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="text-[17px] font-bold text-slate-900 dark:text-white leading-tight">{selectedTarget?.name}</h3>
                                        <div className="flex items-center gap-2">
                                            <span className={cn("text-[11px] font-bold uppercase tracking-wider", onlineUsers.includes(String(selectedChatId)) ? "text-red-600" : "text-slate-400")}>
                                                {onlineUsers.includes(String(selectedChatId)) ? 'Active Now' : 'Offline'}
                                            </span>
                                            <span className="text-slate-300">•</span>
                                            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">{selectedTarget?.role}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button variant="ghost" size="icon" className="w-10 h-10 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all"><Phone className="w-5 h-5" /></Button>
                                    <Button variant="ghost" size="icon" className="w-10 h-10 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all"><Video className="w-5 h-5" /></Button>
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        onClick={() => setShowProfile(!showProfile)}
                                        className={cn("w-10 h-10 rounded-full text-slate-400 transition-all", showProfile ? "bg-red-50 text-red-600" : "hover:bg-slate-50")}
                                    ><Info className="w-5 h-5" /></Button>
                                </div>
                            </header>

                            {/* Messages Scroll Area */}
                            <ScrollArea className="flex-1 bg-slate-50/50 dark:bg-black/50">
                                <div className="p-8 space-y-8 max-w-4xl mx-auto flex flex-col">
                                    <div className="flex-1" />
                                    <div className="flex flex-col gap-6">
                                        <div className="flex items-center justify-center gap-4 py-4">
                                            <div className="h-[1px] flex-1 bg-slate-200 dark:bg-zinc-800" />
                                            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Today</span>
                                            <div className="h-[1px] flex-1 bg-slate-200 dark:bg-zinc-800" />
                                        </div>

                                        {(messagesState[selectedChatId] || []).map((msg, i) => {
                                            const isMine = msg.senderId === currentUser.id;
                                            return (
                                                <motion.div 
                                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    key={msg.id} 
                                                    className={cn("flex items-end gap-3", isMine ? "flex-row-reverse" : "flex-row")}
                                                >
                                                    {!isMine && (
                                                        <Avatar className="w-8 h-8 mb-1 flex-shrink-0 shadow-sm border border-white dark:border-zinc-800">
                                                            <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white" style={{ backgroundColor: selectedTarget?.color }}>
                                                                {selectedTarget?.initials}
                                                            </div>
                                                        </Avatar>
                                                    )}
                                                    <div className={cn("flex flex-col max-w-[70%]", isMine ? "items-end" : "items-start")}>
                                                        <div className={cn(
                                                            "px-5 py-3.5 rounded-[22px] text-[14px] font-medium shadow-sm relative transition-all group",
                                                            isMine 
                                                                ? "bg-red-600 text-white rounded-br-none shadow-red-600/20" 
                                                                : "bg-white dark:bg-zinc-900 text-slate-800 dark:text-white border border-slate-100 dark:border-white/10 rounded-bl-none"
                                                        )}>
                                                            {msg.content}
                                                            <div className={cn(
                                                                "text-[9px] mt-1.5 font-bold uppercase tracking-wider opacity-60",
                                                                isMine ? "text-right" : "text-left"
                                                            )}>
                                                                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                            </div>
                                                        </div>

                                                        {msg.attachment && (
                                                            <div className="mt-2 block w-full">
                                                                {msg.type === 'image' ? (
                                                                    <div className="relative group overflow-hidden rounded-2xl border-4 border-white dark:border-black shadow-xl">
                                                                        <img src={msg.attachment.url} alt="Attachment" className="max-w-sm w-full h-auto object-cover transition-transform group-hover:scale-105" />
                                                                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                                            <Button size="icon" variant="secondary" className="rounded-full shadow-lg"><Search className="w-4 h-4" /></Button>
                                                                        </div>
                                                                    </div>
                                                                ) : msg.type === 'video' ? (
                                                                    <video src={msg.attachment.url} controls className="max-w-sm rounded-2xl shadow-xl border-4 border-white dark:border-black" />
                                                                ) : msg.type === 'audio' ? (
                                                                    <div className="p-3 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-100 dark:border-zinc-800 shadow-sm flex items-center gap-3">
                                                                        <Button size="icon" variant="ghost" className="rounded-full bg-red-50 text-red-600"><PlaySquare className="w-5 h-5" /></Button>
                                                                        <div className="flex-1 h-8 bg-slate-100 dark:bg-zinc-800 rounded-full relative overflow-hidden">
                                                                            <div className="absolute inset-y-0 left-0 w-1/3 bg-red-400/30" />
                                                                        </div>
                                                                        <span className="text-[10px] font-bold text-slate-400">0:42</span>
                                                                    </div>
                                                                ) : (
                                                                    <a href={msg.attachment.url} download className="flex items-center gap-4 p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl hover:shadow-md transition-all">
                                                                        <div className="p-2 bg-red-50 text-red-600 rounded-lg"><Paperclip className="w-5 h-5" /></div>
                                                                        <div className="flex-1 min-w-0">
                                                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate uppercase tracking-tighter">{msg.attachment.name}</p>
                                                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Strategic Asset</p>
                                                                        </div>
                                                                    </a>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </motion.div>
                                            );
                                        })}
                                        <div ref={scrollRef} />
                                    </div>
                                </div>
                            </ScrollArea>

                            {/* Chat Input Bar */}
                            <div className="p-4 bg-white dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 z-10 shrink-0">
                                <div className="max-w-4xl mx-auto">
                                    <div className="flex items-end gap-4 bg-slate-50 dark:bg-white/5 p-3 rounded-[32px] border border-slate-100 dark:border-white/10 shadow-sm focus-within:shadow-xl focus-within:shadow-red-600/5 focus-within:ring-2 focus-within:ring-red-600/10 transition-all">
                                        <div className="flex items-center gap-1">
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="w-12 h-12 rounded-full text-slate-400 hover:text-red-600 hover:bg-white dark:hover:bg-white/10 shadow-none transition-all"><Smile className="w-6 h-6" /></Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-72 p-4 rounded-3xl shadow-2xl border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900" side="top">
                                                    <div className="grid grid-cols-6 gap-3">
                                                        {EMOJIS.map(e => (
                                                            <button key={e} onClick={() => addEmoji(e)} className="text-2xl hover:scale-125 transition-transform p-1">{e}</button>
                                                        ))}
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                            
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="w-12 h-12 rounded-full text-slate-400 hover:text-red-600 hover:bg-white dark:hover:bg-white/10 shadow-none transition-all"><Plus className="w-6 h-6" /></Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-56 p-3 rounded-3xl shadow-2xl border-slate-100 dark:border-white/10 bg-white dark:bg-zinc-900" side="top">
                                                    <div className="space-y-1">
                                                        <input type="file" id="img-up" className="hidden" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFileUpload(file, 'image'); }} />
                                                        <input type="file" id="file-up" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFileUpload(file, 'file'); }} />
                                                        <button onClick={() => document.getElementById('img-up')?.click()} className="w-full flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-white/10 rounded-2xl text-[11px] font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300 transition-all"><ImageIcon className="w-5 h-5 text-red-600" /> Photos</button>
                                                        <button onClick={() => document.getElementById('file-up')?.click()} className="w-full flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-white/10 rounded-2xl text-[11px] font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300 transition-all"><Paperclip className="w-5 h-5 text-red-600" /> Files</button>
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                        </div>

                                        <Textarea 
                                            value={messageInput}
                                            onChange={(e) => setMessageInput(e.target.value)}
                                            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                                            placeholder="Write your message..." 
                                            className="flex-1 bg-transparent border-none focus-visible:ring-0 min-h-[48px] max-h-32 py-4 text-sm font-medium custom-scrollbar resize-none text-slate-900 dark:text-white placeholder:text-slate-400"
                                        />

                                        <div className="flex items-center gap-2">
                                            <Button 
                                                onClick={() => { if (!isRecording) startRecording(); else stopRecording(); }}
                                                size="icon" 
                                                className={cn(
                                                    "w-12 h-12 rounded-full transition-all shadow-md active:scale-90",
                                                    isRecording ? "bg-red-500 text-white animate-pulse shadow-red-500/30" : "bg-white dark:bg-zinc-800 text-slate-400 hover:text-red-600 hover:shadow-lg"
                                                )}
                                            ><Mic className="w-5 h-5" /></Button>
                                            <Button 
                                                onClick={handleSendMessage}
                                                disabled={!messageInput.trim()}
                                                className="w-12 h-12 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/30 active:scale-95 transition-all"
                                            ><Send className="w-5 h-5 translate-x-0.5" /></Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-white dark:bg-black font-outfit">
                            <div className="w-40 h-40 rounded-[48px] bg-red-50 dark:bg-red-600/5 flex items-center justify-center mb-10 relative">
                                <MessageCircle className="w-16 h-16 text-red-600/20" />
                                <div className="absolute -bottom-4 -right-4 w-12 h-12 rounded-2xl bg-red-600 flex items-center justify-center text-white shadow-xl shadow-red-600/30"><Plus className="w-6 h-6" /></div>
                            </div>
                            <h3 className="text-4xl font-bold text-slate-900 dark:text-white mb-6">Select a Conversation</h3>
                            <p className="text-slate-400 font-medium text-lg max-w-sm leading-relaxed">
                                Choose an operator from the left sidebar to begin encrypted end-to-end communication.
                            </p>
                        </div>
                    )}
                </main>

                {/* 4. Profile Detail Pane (Right) */}
                <AnimatePresence>
                    {showProfile && selectedChatId && (
                        <motion.aside 
                            initial={{ width: 0, opacity: 0 }}
                            animate={{ width: 400, opacity: 1 }}
                            exit={{ width: 0, opacity: 0 }}
                            className="bg-white dark:bg-black border-l border-slate-200 dark:border-white/10 flex flex-col flex-shrink-0 z-20 shadow-2xl relative"
                        >
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowProfile(false);
                                }}
                                className="absolute top-6 right-6 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 z-50"
                            ><X className="w-5 h-5 text-slate-400" /></Button>

                            <ScrollArea className="flex-1">
                                <div className="p-10 pt-16 flex flex-col items-center text-center">
                                    <div className="relative mb-8">
                                        <Avatar className="w-40 h-40 shadow-2xl border-4 border-white dark:border-zinc-900 ring-4 ring-red-600/20">
                                            <div className="w-full h-full flex items-center justify-center text-white font-bold text-4xl" style={{ backgroundColor: selectedTarget?.color }}>
                                                {selectedTarget?.initials}
                                            </div>
                                        </Avatar>
                                        {onlineUsers.includes(String(selectedChatId)) && (
                                            <div className="absolute bottom-4 right-4 w-8 h-8 bg-red-600 border-4 border-white dark:border-black rounded-full shadow-lg" />
                                        )}
                                    </div>
                                    <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">{selectedTarget?.name}</h3>
                                    <p className="text-sm font-bold text-red-600 dark:text-red-400 uppercase tracking-widest mb-10">{selectedTarget?.role}</p>
                                    
                                    <div className="flex gap-4 mb-12 w-full justify-center">
                                        <Button variant="outline" size="icon" className="w-14 h-14 rounded-2xl border-slate-200 dark:border-white/10 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all"><Phone className="w-5 h-5" /></Button>
                                        <Button variant="outline" size="icon" className="w-14 h-14 rounded-2xl border-slate-200 dark:border-white/10 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all"><Video className="w-5 h-5" /></Button>
                                        <Button variant="outline" size="icon" className="w-14 h-14 rounded-2xl border-slate-200 dark:border-white/10 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all"><MoreHorizontal className="w-5 h-5" /></Button>
                                    </div>

                                    <div className="w-full space-y-6 text-left">
                                        <div className="p-6 bg-slate-50 dark:bg-white/5 rounded-3xl border border-slate-100 dark:border-white/10 group hover:border-red-200 dark:hover:border-red-600/30 transition-all">
                                            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-2">Phone Number</p>
                                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{selectedTarget?.phone}</p>
                                        </div>
                                        <div className="p-6 bg-slate-50 dark:bg-white/5 rounded-3xl border border-slate-100 dark:border-white/10 group hover:border-red-200 dark:hover:border-red-600/30 transition-all">
                                            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-2">Email Address</p>
                                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{selectedTarget?.email}</p>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-6 bg-slate-50 dark:bg-white/5 rounded-3xl border border-slate-100 dark:border-white/10 group hover:border-red-200 dark:hover:border-red-600/30 transition-all">
                                                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-2">Department</p>
                                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{selectedTarget?.department}</p>
                                            </div>
                                            <div className="p-6 bg-slate-50 dark:bg-white/5 rounded-3xl border border-slate-100 dark:border-white/10 group hover:border-red-200 dark:hover:border-red-600/30 transition-all">
                                                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-2">Location</p>
                                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Orbital Base 1</p>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="mt-12 w-full p-8 bg-red-600 rounded-[40px] text-white shadow-2xl shadow-red-600/40 relative overflow-hidden group">
                                        <Shield className="w-20 h-20 absolute -bottom-4 -right-4 opacity-10 group-hover:scale-110 transition-transform" />
                                        <h4 className="text-lg font-bold mb-2 flex items-center gap-2"><CheckCircle2 className="w-5 h-5" /> Verified Profile</h4>
                                        <p className="text-[11px] font-medium opacity-80 leading-relaxed uppercase tracking-wider">This operative is a verified member of the RedBot Strategic Network.</p>
                                    </div>
                                </div>
                            </ScrollArea>
                        </motion.aside>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default ChatPage;
