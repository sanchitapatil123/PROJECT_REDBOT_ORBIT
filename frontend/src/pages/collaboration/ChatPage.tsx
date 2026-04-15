import React, { useState, useReducer, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    MessageSquare, Send, Paperclip, Image as ImageIcon, Mic, Star, 
    Search, Clock, ChevronRight, UserCircle, MoreHorizontal,
    Users, User as UserIcon, Hash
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
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = "http://localhost:5000";

interface Team {
    id: string;
    name: string;
    description: string;
    members: string[];
}

const ChatPage = () => {
    const { user: authUser, role: authRole, profile: authProfile, token } = useAuth();
    const [messagesState, dispatchMessages] = useReducer(messagesReducer, initialMessages);
    
    // View Management
    const [viewMode, setViewMode] = useState<'private' | 'teams'>('private');
    const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
    
    // Data State
    const [myTeams, setMyTeams] = useState<Team[]>([]);
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
    
    // UI State
    const [messageInput, setMessageInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [isSavedOnly, setIsSavedOnly] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [socket, setSocket] = useState<Socket | null>(null);

    const roleColors: any = { admin: '#C8102E', team_leader: '#1B1F3B', senior: '#2D3748', junior: '#4A5568', intern: '#718096' };

    const currentUser: User = {
        id: authUser?.id || 'demo',
        name: authProfile?.full_name || 'User',
        initials: (authProfile?.full_name || 'U').charAt(0).toUpperCase(),
        role: (authRole as any) || 'junior',
        color: '#C8102E',
        online: true
    };

    // Fetch Initial Data
    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch Users
                const usersRes = await fetch('http://localhost:5000/api/settings/profiles', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const usersData = await usersRes.json();
                if (Array.isArray(usersData)) {
                    setAllUsers(usersData.map((u: any) => ({
                        id: u.user_id,
                        name: u.full_name,
                        initials: u.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase(),
                        role: u.role,
                        color: roleColors[u.role] || '#666',
                        online: false
                    })));
                }

                // Fetch Teams
                const teamsRes = await fetch('http://localhost:5000/api/teams', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const teamsData = await teamsRes.json();
                if (Array.isArray(teamsData)) setMyTeams(teamsData);

            } catch (err) { console.error('Data fetch failed', err); }
        };
        if (token) fetchData();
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
            console.log('[REALTIME] Received message:', data);
            
            const isTeam = !!data.teamId;
            const chatKey = isTeam ? data.teamId : (data.senderId === authUser?.id ? data.recipientId : data.senderId);

            if (data.senderId !== authUser?.id || data.teamId) { 
                dispatchMessages({ 
                    type: 'ADD_MESSAGE', 
                    chatId: chatKey, 
                    message: {
                        ...data,
                        createdAt: new Date(data.createdAt).getTime(),
                        saved: data.is_saved === 1,
                        type: data.type || 'text',
                        attachment: data.attachment
                    } 
                });
            }
        });

        return () => { newSocket.close(); };
    }, [authUser]);

    // Auto-Join Teams on Socket Connect
    useEffect(() => {
        if (socket && myTeams.length > 0) {
            myTeams.forEach(team => {
                socket.emit('join_team', team.id);
                console.log('[SOCKET] Joined team room:', team.id);
            });
        }
    }, [socket, myTeams]);

    // Fetch History when Selecting Chat
    useEffect(() => {
        if (!selectedChatId || !authUser?.id) return;

        const fetchHistory = async () => {
            const endpoint = viewMode === 'teams' 
                ? `http://localhost:5000/api/chat-realtime/team/${selectedChatId}`
                : `http://localhost:5000/api/chat-realtime/direct/${selectedChatId}`;

            try {
                const res = await fetch(endpoint, {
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
                        teamId: m.team_id,
                        content: m.content,
                        createdAt: new Date(m.created_at).getTime(),
                        saved: m.is_saved === 1,
                        type: m.type || 'text',
                        attachment: m.attachment_url ? { name: m.attachment_name || 'File', url: m.attachment_url } : undefined
                    }));
                    dispatchMessages({ type: 'SET_MESSAGES', chatId: selectedChatId, messages: formatted });
                }
            } catch (err) { console.error('History fetch failed', err); }
        };
        fetchHistory();
    }, [selectedChatId, viewMode, authUser?.id, token]);

    const handleSendMessage = () => {
        if (!messageInput.trim() || !selectedChatId || !socket) return;
        
        const msg: any = {
            senderId: currentUser.id,
            content: messageInput,
            type: 'text'
        };

        if (viewMode === 'teams') {
            msg.teamId = selectedChatId;
        } else {
            msg.recipientId = selectedChatId;
        }

        // Optimistic UI update
        const tempId = `temp-${Date.now()}`;
        dispatchMessages({ 
            type: 'ADD_MESSAGE', 
            chatId: selectedChatId, 
            message: { ...msg, id: tempId, createdAt: Date.now(), saved: false, senderName: currentUser.name } 
        });

        socket.emit('send_message', msg);
        setMessageInput("");
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video' | 'file') => {
        const file = e.target.files?.[0];
        if (!file || !selectedChatId || !socket) return;

        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch("http://localhost:5000/api/upload", {
                method: "POST",
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
            const data = await res.json();
            
            if (data.url) {
                const msg: any = {
                    senderId: currentUser.id,
                    content: `Shared ${type}: ${file.name}`,
                    type: type,
                    attachment: { name: file.name, url: data.url }
                };

                if (viewMode === 'teams') msg.teamId = selectedChatId;
                else msg.recipientId = selectedChatId;

                dispatchMessages({ 
                    type: 'ADD_MESSAGE', 
                    chatId: selectedChatId, 
                    message: { ...msg, id: Date.now().toString(), createdAt: Date.now(), saved: false, senderName: currentUser.name } 
                });
                
                socket.emit('send_message', msg);
                toast.success(`${type.toUpperCase()} Sent`);
            }
        } catch (err) {
            toast.error("Upload failed");
        } finally {
            setIsUploading(false);
        }
    };

    const getVisibleMessages = (chatId: string) => {
        const msgs = messagesState[chatId] || [];
        return msgs.filter(m => {
            const isRecent = (Date.now() - m.createdAt) < 86400000;
            const matchesSaved = isSavedOnly ? m.saved : true;
            return (m.saved || isRecent) && matchesSaved;
        });
    };

    const selectedTarget = viewMode === 'teams' 
        ? myTeams.find(t => t.id === selectedChatId)
        : allUsers.find(u => u.id === selectedChatId);

    const filteredSidebarItems = viewMode === 'teams'
        ? myTeams.filter(t => t.name.toLowerCase().includes(searchQuery.toLowerCase()))
        : allUsers.filter(u => u.id !== currentUser.id && u.name.toLowerCase().includes(searchQuery.toLowerCase()));

    return (
        <div className="flex flex-1 bg-white rounded-3xl overflow-hidden border border-sidebar-border shadow-2xl relative z-10">
            {/* Sidebar */}
            <aside className="w-80 flex-shrink-0 bg-gray-50/30 border-r border-gray-100 flex flex-col">
                <div className="p-6 border-b border-gray-100 bg-white shadow-sm">
                    <h2 className="text-xl font-black text-gray-900 uppercase tracking-tighter mb-4 flex items-center gap-2">
                        <MessageSquare className="w-6 h-6 text-red-600" />
                        Messages
                    </h2>
                    
                    {/* View Switcher */}
                    <div className="flex p-1 bg-gray-100 rounded-xl mb-4">
                        <button 
                            onClick={() => { setViewMode('private'); setSelectedChatId(null); }}
                            className={cn(
                                "flex-1 flex items-center justify-center gap-2 py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all",
                                viewMode === 'private' ? "bg-white text-red-600 shadow-sm" : "text-gray-400 hover:text-gray-600"
                            )}
                        >
                            <UserIcon className="w-3.5 h-3.5" /> Private
                        </button>
                        <button 
                            onClick={() => { setViewMode('teams'); setSelectedChatId(null); }}
                            className={cn(
                                "flex-1 flex items-center justify-center gap-2 py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all",
                                viewMode === 'teams' ? "bg-white text-red-600 shadow-sm" : "text-gray-400 hover:text-gray-600"
                            )}
                        >
                            <Users className="w-3.5 h-3.5" /> Teams
                        </button>
                    </div>

                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={viewMode === 'teams' ? "Search teams..." : "Search people..."} 
                            className="pl-10 bg-gray-50 border-none h-11 rounded-xl font-medium"
                        />
                    </div>
                </div>

                <ScrollArea className="flex-1">
                    <div className="p-3 space-y-1">
                        {filteredSidebarItems.map((item: any) => (
                            <button 
                                key={item.id}
                                onClick={() => setSelectedChatId(item.id)}
                                className={cn(
                                    "w-full flex items-center gap-3 p-4 rounded-2xl text-left transition-all group",
                                    selectedChatId === item.id ? "bg-white shadow-xl ring-1 ring-red-500/20" : "hover:bg-white/50"
                                )}
                            >
                                <div className="relative flex-shrink-0">
                                    <Avatar className="w-12 h-12 border-2 border-white shadow-sm ring-1 ring-gray-100">
                                        {viewMode === 'teams' ? (
                                            <div className="w-full h-full flex items-center justify-center bg-gray-900 text-white font-black text-sm uppercase">
                                                {item.name.substring(0, 2)}
                                            </div>
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: item.color }}>
                                                {item.initials}
                                            </div>
                                        )}
                                    </Avatar>
                                    {viewMode === 'private' && onlineUsers.includes(item.id) && (
                                        <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full shadow-sm" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-black text-gray-900 truncate uppercase tracking-tight">{item.name}</h4>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest truncate">
                                        {viewMode === 'teams' ? `${item.members?.length || 0} Members` : item.role}
                                    </p>
                                </div>
                                <ChevronRight className={cn("w-4 h-4 text-gray-300 transition-transform", selectedChatId === item.id && "translate-x-1 text-red-500")} />
                            </button>
                        ))}
                    </div>
                </ScrollArea>
            </aside>

            {/* Chat Area */}
            <main className="flex-1 flex flex-col bg-white min-w-0 relative">
                {selectedChatId ? (
                    <>
                        <header className="h-20 flex-shrink-0 flex items-center justify-between px-8 border-b border-gray-50 bg-white/80 backdrop-blur-md sticky top-0 z-20">
                            <div className="flex items-center gap-4">
                                <Avatar className="w-10 h-10 shadow-sm border border-gray-100">
                                    {viewMode === 'teams' ? (
                                        <div className="w-full h-full flex items-center justify-center bg-gray-900 text-white font-black text-xs uppercase">
                                            {(selectedTarget as Team)?.name.substring(0, 2)}
                                        </div>
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-white font-bold text-xs" style={{ backgroundColor: (selectedTarget as User)?.color }}>
                                            {(selectedTarget as User)?.initials}
                                        </div>
                                    )}
                                </Avatar>
                                <div>
                                    <h3 className="text-lg font-black text-gray-900 uppercase tracking-tighter">{selectedTarget?.name}</h3>
                                    <div className="flex items-center gap-2">
                                        {viewMode === 'teams' ? (
                                            <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest flex items-center gap-1">
                                                <Hash className="w-3 h-3" /> Team Channel
                                            </span>
                                        ) : (
                                            <p className={cn("text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-1.5", onlineUsers.includes(selectedChatId) ? "text-green-500" : "text-gray-400")}>
                                                <span className={cn("w-1.5 h-1.5 rounded-full", onlineUsers.includes(selectedChatId) ? "bg-green-500" : "bg-gray-400")} />
                                                {onlineUsers.includes(selectedChatId) ? 'Active Now' : 'Offline'}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button 
                                    variant="ghost" size="icon" 
                                    onClick={() => setIsSavedOnly(!isSavedOnly)}
                                    className={cn("w-10 h-10 rounded-xl", isSavedOnly ? "text-yellow-500 bg-yellow-50" : "text-gray-400")}
                                >
                                    <Star className={cn("w-5 h-5", isSavedOnly && "fill-current")} />
                                </Button>
                                <Button variant="ghost" size="icon" className="w-10 h-10 text-gray-400 hover:bg-gray-50 rounded-xl"><MoreHorizontal className="w-5 h-5" /></Button>
                            </div>
                        </header>

                        <ScrollArea className="flex-1 p-8">
                            <div className="space-y-8 max-w-4xl mx-auto pb-8">
                                {getVisibleMessages(selectedChatId).map((msg, i, arr) => {
                                    const isMine = msg.senderId === currentUser.id;
                                    const showSender = !isMine && (i === 0 || arr[i-1].senderId !== msg.senderId);
                                    
                                    return (
                                        <div key={msg.id} className={cn("flex gap-3", isMine ? "justify-end" : "justify-start")}>
                                            {!isMine && showSender && (
                                                <Avatar className="w-8 h-8 mt-1 border border-gray-100 shadow-sm flex-shrink-0">
                                                    <div className="w-full h-full flex items-center justify-center bg-gray-100 text-[10px] font-bold text-gray-600 uppercase">
                                                        {msg.senderName?.charAt(0) || '?'}
                                                    </div>
                                                </Avatar>
                                            )}
                                            {!isMine && !showSender && <div className="w-8" />}
                                            
                                            <div className={cn("max-w-[75%] space-y-1.5", isMine ? "text-right" : "text-left")}>
                                                {showSender && viewMode === 'teams' && (
                                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-tighter ml-1 mb-1">{msg.senderName}</p>
                                                )}
                                                <div className={cn(
                                                    "px-5 py-3 rounded-2xl text-sm font-medium shadow-sm leading-relaxed inline-block group relative",
                                                    isMine 
                                                        ? "bg-red-600 text-white rounded-tr-none hover:shadow-red-500/20 shadow-md" 
                                                        : "bg-gray-100 text-gray-900 rounded-tl-none hover:bg-gray-200/50"
                                                )}>
                                                    {msg.content}
                                                </div>
                                                
                                                {msg.attachment && (
                                                    <div className={cn("mt-2 p-1 rounded-2xl border overflow-hidden max-w-sm inline-block", isMine ? "bg-red-500/5 border-red-100" : "bg-white border-gray-100 shadow-sm")}>
                                                        {msg.type === 'image' ? (
                                                            <div className="relative group overflow-hidden rounded-xl">
                                                                <img src={msg.attachment.url} alt="Attachment" className="w-full h-auto max-h-80 object-cover transition-transform group-hover:scale-105" />
                                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                                    <a href={msg.attachment.url} target="_blank" rel="noreferrer" className="bg-white text-black px-4 py-2 rounded-full text-[10px] font-black uppercase">View Full</a>
                                                                </div>
                                                            </div>
                                                        ) : msg.type === 'video' ? (
                                                            <video src={msg.attachment.url} controls className="w-full rounded-xl shadow-sm" />
                                                        ) : (
                                                            <div className="flex items-center gap-4 p-4">
                                                                <div className="w-12 h-12 bg-red-100 text-red-600 flex items-center justify-center rounded-xl font-black text-xs">DOC</div>
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="text-xs font-black text-gray-900 truncate">{msg.attachment.name}</p>
                                                                    <p className="text-[10px] text-gray-400 font-bold uppercase">Ready to download</p>
                                                                </div>
                                                                <a 
                                                                    href={msg.attachment.url} 
                                                                    download={msg.attachment.name}
                                                                    className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors"
                                                                >
                                                                    <Paperclip className="w-5 h-5" />
                                                                </a>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                                
                                                <div className={cn("flex items-center gap-1.5 mt-1 px-1", isMine ? "justify-end" : "justify-start")}>
                                                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
                                                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                                                    </p>
                                                    {isMine && <div className="w-1 h-1 rounded-full bg-red-500/30" />}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </ScrollArea>

                        {/* Input Area */}
                        <div className="p-8 pt-0 bg-white">
                            <div className="max-w-4xl mx-auto relative">
                                <div className="bg-gray-50 rounded-[24px] p-2 border border-gray-100 shadow-xl shadow-gray-100/50 flex flex-col focus-within:ring-2 focus-within:ring-red-500/20 transition-all">
                                    <Textarea 
                                        value={messageInput}
                                        onChange={(e) => setMessageInput(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleSendMessage();
                                            }
                                        }}
                                        placeholder={`Message ${selectedTarget?.name}...`} 
                                        className="border-none bg-transparent focus-visible:ring-0 min-h-[60px] h-[60px] resize-none font-medium text-sm px-4 py-3 placeholder:text-gray-400 placeholder:font-bold placeholder:uppercase placeholder:tracking-widest placeholder:text-[10px]" 
                                    />
                                    <div className="flex items-center justify-between px-3 py-2 border-t border-gray-200/50 mt-2">
                                        <div className="flex items-center gap-1">
                                            <input type="file" id="msg-file-upload" className="hidden" onChange={(e) => handleFileUpload(e, 'file')} />
                                            <input type="file" id="msg-img-upload" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'image')} />
                                            
                                            <Button 
                                                size="icon" variant="ghost" 
                                                className={cn("w-10 h-10 rounded-xl", isRecording ? "text-red-600 bg-red-50" : "text-gray-400 hover:text-red-600")}
                                                onClick={() => { setIsRecording(!isRecording); if (!isRecording) toast.info("Voice Message recording started..."); }}
                                            >
                                                <Mic className="w-5 h-5" />
                                            </Button>
                                            <Button 
                                                size="icon" variant="ghost" className="w-10 h-10 text-gray-400 hover:text-red-600 rounded-xl"
                                                onClick={() => document.getElementById('msg-file-upload')?.click()}
                                                disabled={isUploading}
                                            >
                                                <Paperclip className={cn("w-5 h-5", isUploading && "animate-spin text-red-500")} />
                                            </Button>
                                            <Button 
                                                size="icon" variant="ghost" className="w-10 h-10 text-gray-400 hover:text-red-600 rounded-xl"
                                                onClick={() => document.getElementById('msg-img-upload')?.click()}
                                            >
                                                <ImageIcon className="w-5 h-5" />
                                            </Button>
                                        </div>
                                        <Button 
                                            onClick={handleSendMessage}
                                            disabled={!messageInput.trim() || isUploading}
                                            className="bg-red-600 hover:bg-red-700 text-white rounded-xl h-10 px-6 font-black uppercase text-xs tracking-[0.2em] shadow-lg shadow-red-500/30 active:scale-95 transition-all"
                                        >
                                            Send <Send className="w-4 h-4 ml-2" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-white">
                        <div className="w-32 h-32 rounded-full bg-red-50 flex items-center justify-center mb-8 relative">
                            <div className="absolute inset-0 bg-red-500/20 blur-3xl rounded-full animate-pulse" />
                            <MessageSquare className="w-16 h-16 text-red-500 relative z-10" />
                        </div>
                        <h3 className="text-3xl font-black text-gray-900 uppercase tracking-tighter mb-4">Your Inbox</h3>
                        <p className="text-sm text-gray-400 font-bold uppercase tracking-widest max-w-[320px] leading-relaxed">
                            {viewMode === 'teams' 
                                ? "Select a team room from the sidebar to chat with your collaborators."
                                : "Search for a colleague or choose an active conversation to start chatting."
                            }
                        </p>
                    </div>
                )}
            </main>

            {/* Right Panel: Shared & Members */}
            <aside className="w-80 bg-gray-50/20 border-l border-gray-100 p-8 hidden 2xl:block overflow-y-auto no-scrollbar">
                {selectedChatId && viewMode === 'teams' ? (
                    <div className="space-y-10">
                        <div>
                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em] mb-6">Team Members</h4>
                            <div className="space-y-4">
                                {allUsers.filter((u: any) => (selectedTarget as Team)?.members?.includes(u.id)).map((member: any) => (
                                    <div key={member.id} className="flex items-center gap-3">
                                        <div className="relative">
                                            <Avatar className="w-9 h-9 border border-white shadow-sm ring-1 ring-gray-100">
                                                <div className="w-full h-full flex items-center justify-center text-white font-bold text-[10px]" style={{ backgroundColor: member.color }}>
                                                    {member.initials}
                                                </div>
                                            </Avatar>
                                            {onlineUsers.includes(member.id) && (
                                                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-black text-gray-900 truncate uppercase tracking-tight">{member.name}</p>
                                            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">{member.role}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div>
                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em] mb-6">Team Details</h4>
                            <div className="p-5 bg-white rounded-2xl border border-gray-100 shadow-sm space-y-3">
                                <p className="text-xs font-medium text-gray-600 leading-relaxed italic">
                                    {(selectedTarget as Team)?.description || "No description provided for this team room."}
                                </p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-10">
                        <div>
                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em] mb-6">Recently Active</h4>
                            <div className="space-y-5">
                                {allUsers.filter(u => onlineUsers.includes(u.id)).slice(0, 8).map(user => (
                                    <div key={user.id} className="flex items-center gap-3 cursor-pointer hover:translate-x-1 transition-transform" onClick={() => { setViewMode('private'); setSelectedChatId(user.id); }}>
                                        <div className="relative">
                                            <Avatar className="w-10 h-10 border border-white shadow-sm ring-1 ring-gray-100">
                                                <div className="w-full h-full flex items-center justify-center text-white font-bold text-[10px]" style={{ backgroundColor: user.color }}>{user.initials}</div>
                                            </Avatar>
                                            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-black text-gray-900 uppercase tracking-tight">{user.name}</p>
                                            <p className="text-[9px] text-green-500 font-black uppercase tracking-widest">Active Now</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                <div className="mt-12 p-6 bg-red-600 rounded-[28px] text-white shadow-xl shadow-red-500/20">
                    <Clock className="w-6 h-6 mb-4 opacity-50" />
                    <h5 className="text-sm font-black uppercase tracking-tighter mb-2">Secure Channels</h5>
                    <p className="text-[10px] font-bold opacity-70 leading-relaxed uppercase tracking-[0.15em]">
                        All RedBot Orbit communications are processed in real-time and encrypted across secure enterprise channels.
                    </p>
                </div>
            </aside>
        </div>
    );
};

export default ChatPage;
