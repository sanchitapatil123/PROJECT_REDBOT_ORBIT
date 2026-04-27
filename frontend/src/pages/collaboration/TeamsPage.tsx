import React, { useState, useReducer, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Users, Plus, Check, Search, Send, 
    Paperclip, Image as ImageIcon, Video, MoreHorizontal,
    Smile, Mic, Hash, X, UserPlus, Clock, Info, ChevronRight,
    Zap, MessageCircle, Boxes, Bell, Settings, PlaySquare,
    Shield, CheckCircle2, Target, Users2
} from 'lucide-react';
import { 
    User, Team, Message, initialMessages, 
    messagesReducer, teamsReducer 
} from '@/store/TeamsReducers';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
    Dialog, DialogContent, DialogHeader, DialogTitle, 
    DialogTrigger, DialogFooter 
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SOCKET_URL, API_BASE } from '@/config';
import { io, Socket } from 'socket.io-client';
import { toast } from 'sonner';

const EMOJIS = ["😀", "😂", "🥰", "😍", "🤩", "🤔", "🫡", "👍", "🔥", "🚀", "✨", "💯", "✅", "❌", "⚠️", "🚨", "🎯", "🛡️", "💼", "⚙️"];

const TeamsPage = () => {
    const { user: authUser, role: authRole, profile: authProfile, token } = useAuth();
    const [teamsState, dispatchTeams] = useReducer(teamsReducer, []);
    const [messagesState, dispatchMessages] = useReducer(messagesReducer, initialMessages);
    
    // View Management
    const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
    const [showTeamInfo, setShowTeamInfo] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    
    // Data State
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
    
    // UI State
    const [messageInput, setMessageInput] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [socket, setSocket] = useState<Socket | null>(null);
    const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
    const audioChunks = useRef<Blob[]>([]);
    const [isCreateTeamOpen, setIsCreateTeamOpen] = useState(false);
    const [newTeamName, setNewTeamName] = useState("");
    const [newTeamDesc, setNewTeamDesc] = useState("");
    const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
    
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
    }, [messagesState, selectedTeamId]);

    // Fetch Data
    useEffect(() => {
        const fetchData = async () => {
            if (!token) return;
            try {
                // Fetch Users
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
                        online: false
                    })));
                }

                // Fetch Teams
                const teamsRes = await fetch(`${API_BASE}/teams`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const teamsData = await teamsRes.json();
                if (Array.isArray(teamsData)) {
                    const formatted = teamsData.map((t: any) => ({
                        ...t,
                        id: String(t.id),
                        members: t.members?.map((m: any) => String(m))
                    }));
                    dispatchTeams({ type: 'SET_TEAMS', teams: formatted });
                }
            } catch (err) { console.error('Fetch failed', err); }
        };
        fetchData();
    }, [token]);

    // Socket Setup
    useEffect(() => {
        const newSocket = io(SOCKET_URL);
        setSocket(newSocket);
        if (authUser?.id) newSocket.emit('register', authUser.id);
        
        newSocket.on('online_users', (users) => setOnlineUsers(users));

        newSocket.on('receive_message', (data) => {
            if (data.teamId) {
                dispatchMessages({ 
                    type: 'ADD_MESSAGE', 
                    chatId: String(data.teamId), 
                    message: {
                        ...data,
                        id: String(data.id),
                        senderId: String(data.senderId),
                        teamId: String(data.teamId),
                        createdAt: new Date(data.createdAt).getTime(),
                        saved: data.is_saved === 1,
                        type: data.type || 'text',
                        attachment: data.attachment
                    }
                });
            }
        });

        newSocket.on('new_team_added', (team) => {
            dispatchTeams({ type: 'ADD_TEAM', team });
            toast.info(`Squad Deployment: ${team.name}`);
        });

        return () => { newSocket.close(); };
    }, [authUser]);

    // Join rooms when teams load
    useEffect(() => {
        if (socket && teamsState.length > 0) {
            teamsState.forEach(t => socket.emit('join_team', t.id));
        }
    }, [socket, teamsState]);

    // History fetch when selecting team
    useEffect(() => {
        if (!selectedTeamId || !token) return;
        const fetchHistory = async () => {
            try {
                const res = await fetch(`${API_BASE}/chat-realtime/team/${selectedTeamId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (Array.isArray(data)) {
                    const formatted = data.map((m: any) => ({
                        id: m.id,
                        senderId: m.sender_id,
                        senderName: m.senderName,
                        senderAvatar: m.senderAvatar,
                        teamId: m.team_id,
                        content: m.content,
                        createdAt: new Date(m.created_at).getTime(),
                        saved: m.is_saved === 1,
                        type: m.type || 'text',
                        attachment: m.attachment_url ? { name: m.attachment_name || 'File', url: m.attachment_url.startsWith('http') ? m.attachment_url : `${API_BASE}${m.attachment_url}` } : undefined
                    }));
                    dispatchMessages({ type: 'SET_MESSAGES', chatId: selectedTeamId, messages: formatted });
                }
            } catch (err) { console.error('History fetch failed', err); }
        };
        fetchHistory();
    }, [selectedTeamId, token]);

    const handleSendMessage = () => {
        if (!messageInput.trim() || !selectedTeamId || !socket) return;
        const msg: any = {
            senderId: currentUser.id,
            teamId: selectedTeamId,
            content: messageInput,
            type: 'text'
        };
        dispatchMessages({ 
            type: 'ADD_MESSAGE', 
            chatId: selectedTeamId, 
            message: { ...msg, id: `temp-${Date.now()}`, createdAt: Date.now(), saved: false, senderName: currentUser.name } 
        });
        socket.emit('send_message', msg);
        setMessageInput("");
    };

    const handleFileUpload = async (file: File, type: 'image' | 'video' | 'file' | 'audio') => {
        if (!file || !selectedTeamId || !socket) return;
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
                    teamId: selectedTeamId,
                    content: type === 'audio' ? 'Voice Update' : `Shared ${type}: ${file.name}`,
                    type: type,
                    attachment: { name: file.name, url: data.url }
                };
                dispatchMessages({ 
                    type: 'ADD_MESSAGE', 
                    chatId: selectedTeamId, 
                    message: { ...msg, id: Date.now().toString(), createdAt: Date.now(), saved: false, senderName: currentUser.name } 
                });
                socket.emit('send_message', msg);
                toast.success(`${type.toUpperCase()} Dispatched`);
            }
        } catch (err) { toast.error("Dispatch failed"); } finally { setIsUploading(false); }
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            audioChunks.current = [];
            recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunks.current.push(e.data); };
            recorder.onstop = () => {
                const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
                const audioFile = new File([audioBlob], `squad_voice_${Date.now()}.webm`, { type: 'audio/webm' });
                handleFileUpload(audioFile, 'audio');
                stream.getTracks().forEach(track => track.stop());
            };
            recorder.start();
            setMediaRecorder(recorder);
            setIsRecording(true);
        } catch (err) { toast.error("Microphone access denied"); }
    };

    const stopRecording = () => { if (mediaRecorder) { mediaRecorder.stop(); setIsRecording(false); setMediaRecorder(null); } };

    const handleCreateTeam = async () => {
        if (!newTeamName.trim()) return toast.error("Designation required");
        try {
            const res = await fetch(`${API_BASE}/teams`, {
                method: "POST",
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify({
                    name: newTeamName,
                    description: newTeamDesc,
                    user_ids: selectedMembers
                })
            });
            const data = await res.json();
            if (data.id) {
                toast.success("Squad Deployed");
                setIsCreateTeamOpen(false);
                setNewTeamName("");
                setNewTeamDesc("");
                setSelectedMembers([]);
                const teamsRes = await fetch(`${API_BASE}/teams`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const teamsData = await teamsRes.json();
                if (Array.isArray(teamsData)) dispatchTeams({ type: 'SET_TEAMS', teams: teamsData });
            }
        } catch (err) { toast.error("Deployment failed"); }
    };

    const addEmoji = (emoji: string) => { setMessageInput(prev => prev + emoji); };

    const filteredTeams = teamsState.filter(t => t.name.toLowerCase().includes(searchQuery.toLowerCase()));
    const activeTeam = teamsState.find(t => t.id === selectedTeamId);

    return (
        <div className="flex-1 flex flex-col w-full h-full bg-white dark:bg-black overflow-hidden font-outfit">
            <div className="flex flex-1 min-h-0 w-full overflow-hidden">
                {/* 1. Squad List Pane */}
                <aside className="w-[320px] lg:w-[380px] flex-shrink-0 bg-white dark:bg-black border-r border-slate-200 dark:border-white/10 flex flex-col z-10">
                    <div className="p-6 pb-4">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white uppercase tracking-tight">TEAMS</h2>
                            {(authRole === 'admin' || authRole === 'team_leader') && (
                                <Dialog open={isCreateTeamOpen} onOpenChange={setIsCreateTeamOpen}>
                                    <DialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="rounded-full bg-red-50 text-red-600 hover:bg-red-100"><Plus className="w-5 h-5" /></Button>
                                    </DialogTrigger>
                                    <DialogContent className="bg-white dark:bg-black border-slate-200 dark:border-white/10 shadow-2xl rounded-[32px] max-w-md">
                                        <DialogHeader>
                                            <DialogTitle className="text-2xl font-bold text-slate-900 dark:text-white">Initialize New Squad</DialogTitle>
                                        </DialogHeader>
                                        <div className="space-y-6 py-6">
                                            <div className="space-y-2">
                                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Squad Designation</Label>
                                                <Input value={newTeamName} onChange={e => setNewTeamName(e.target.value)} placeholder="e.g. ALPHA UNIT" className="bg-slate-50 dark:bg-slate-800 border-none h-12 text-sm font-bold uppercase" />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Mission Brief</Label>
                                                <Textarea value={newTeamDesc} onChange={e => setNewTeamDesc(e.target.value)} placeholder="Unit objectives..." className="bg-slate-50 dark:bg-slate-800 border-none resize-none h-24 font-medium" />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Mobilize Personnel</Label>
                                                <ScrollArea className="h-40 bg-slate-50 dark:bg-white/5 rounded-2xl p-2">
                                                    {allUsers.filter(u => u.id !== authUser?.id).map(u => (
                                                        <button 
                                                            key={u.id}
                                                            onClick={() => setSelectedMembers(prev => prev.includes(u.id) ? prev.filter(id => id !== u.id) : [...prev, u.id])}
                                                            className={cn("w-full flex items-center justify-between p-3 rounded-xl transition-all mb-1", selectedMembers.includes(u.id) ? "bg-red-600 text-white shadow-lg" : "hover:bg-white dark:hover:bg-white/10")}
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <Avatar className="w-8 h-8"><div className="w-full h-full flex items-center justify-center text-[10px] font-bold" style={{ backgroundColor: u.color }}>{u.initials}</div></Avatar>
                                                                <span className="text-xs font-bold uppercase">{u.name}</span>
                                                            </div>
                                                            {selectedMembers.includes(u.id) ? <Check className="w-4 h-4" /> : <UserPlus className="w-4 h-4 opacity-30" />}
                                                        </button>
                                                    ))}
                                                </ScrollArea>
                                            </div>
                                        </div>
                                        <DialogFooter>
                                            <Button onClick={handleCreateTeam} className="w-full bg-red-600 hover:bg-red-700 text-white h-14 rounded-2xl font-bold uppercase tracking-widest shadow-xl shadow-red-600/20 transition-all">Activate Module</Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            )}
                        </div>
                        <div className="relative group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-red-600 transition-colors" />
                            <Input 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search squads..." 
                                className="pl-11 bg-slate-50 dark:bg-zinc-900 border-none h-12 text-sm font-medium rounded-2xl focus-visible:ring-2 focus-visible:ring-red-600/20"
                            />
                        </div>
                    </div>

                    <ScrollArea className="flex-1">
                        <div className="px-3 pb-6 space-y-1">
                            <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Active Units</div>
                            {filteredTeams.map((team) => (
                                <button 
                                    key={team.id}
                                    onClick={() => setSelectedTeamId(team.id)}
                                    className={cn(
                                        "w-full flex items-center gap-4 p-4 rounded-2xl text-left transition-all relative group",
                                        selectedTeamId === team.id 
                                            ? "bg-red-50 dark:bg-red-600/10" 
                                            : "hover:bg-slate-50 dark:hover:bg-white/5"
                                    )}
                                >
                                    <div className="w-14 h-14 rounded-2xl flex-shrink-0 bg-slate-900 flex items-center justify-center text-white font-black text-xs uppercase shadow-lg overflow-hidden relative">
                                        <div className="absolute inset-0 bg-red-600/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        {team.name.substring(0, 2)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className={cn("text-[15px] font-bold truncate uppercase", selectedTeamId === team.id ? "text-red-700 dark:text-red-400" : "text-slate-800 dark:text-slate-200")}>{team.name}</h4>
                                        <p className="text-[12px] text-slate-400 font-medium truncate uppercase tracking-widest leading-tight">
                                            {team.members?.length || 0} Operators • Tactical
                                        </p>
                                    </div>
                                    {selectedTeamId === team.id && (
                                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-red-600 rounded-r-full shadow-[2px_0_10px_rgba(220,38,38,0.5)]" />
                                    )}
                                </button>
                            ))}
                        </div>
                    </ScrollArea>
                </aside>

                {/* 3. Main Discussion Area */}
                <main className="flex-1 flex flex-col min-w-0 bg-white dark:bg-black relative overflow-hidden shadow-2xl z-0">
                    {selectedTeamId ? (
                        <>
                            <header className="h-20 flex-shrink-0 flex items-center justify-between px-8 border-b border-slate-100 dark:border-white/10 bg-white/80 dark:bg-black/80 backdrop-blur-xl z-10">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-red-600 flex items-center justify-center text-white font-black text-xs uppercase shadow-lg shadow-red-600/20">
                                        {activeTeam?.name.substring(0, 2)}
                                    </div>
                                    <div>
                                        <h3 className="text-[17px] font-bold text-slate-900 dark:text-white leading-tight uppercase tracking-tight">{activeTeam?.name}</h3>
                                        <div className="flex items-center gap-2">
                                            <span className="text-red-600 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1"><Hash className="w-3 h-3" /> Encrypted Unit Channel</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button variant="ghost" size="icon" className="w-10 h-10 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all"><Search className="w-5 h-5" /></Button>
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        onClick={() => setShowTeamInfo(!showTeamInfo)}
                                        className={cn("w-10 h-10 rounded-full text-slate-400 transition-all", showTeamInfo ? "bg-red-50 text-red-600" : "hover:bg-slate-50")}
                                    ><Info className="w-5 h-5" /></Button>
                                </div>
                            </header>

                            <ScrollArea className="flex-1 bg-slate-50/50 dark:bg-slate-950/50">
                                <div className="p-8 space-y-8 max-w-4xl mx-auto flex flex-col">
                                    <div className="flex-1" />
                                    <div className="flex flex-col gap-6">
                                        {(messagesState[selectedTeamId] || []).map((msg, i) => {
                                            const isMine = msg.senderId === currentUser.id;
                                            return (
                                                <motion.div 
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    key={msg.id} 
                                                    className={cn("flex items-end gap-3", isMine ? "flex-row-reverse" : "flex-row")}
                                                >
                                                    {!isMine && (
                                                        <Avatar className="w-8 h-8 mb-1 flex-shrink-0 border border-white dark:border-slate-800 shadow-sm">
                                                            <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white bg-slate-400">
                                                                {msg.senderName?.charAt(0) || '?'}
                                                            </div>
                                                        </Avatar>
                                                    )}
                                                    <div className={cn("flex flex-col max-w-[70%]", isMine ? "items-end" : "items-start")}>
                                                        {!isMine && <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1">{msg.senderName}</span>}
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
                                                                    <img src={msg.attachment.url} alt="Shared" className="max-w-sm rounded-2xl shadow-xl border-4 border-white dark:border-slate-900" />
                                                                ) : msg.type === 'video' ? (
                                                                    <video src={msg.attachment.url} controls className="max-w-sm rounded-2xl shadow-xl border-4 border-white dark:border-slate-900" />
                                                                ) : (
                                                                    <a href={msg.attachment.url} download className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl hover:shadow-md transition-all">
                                                                        <div className="p-2 bg-red-50 text-red-600 rounded-lg"><Paperclip className="w-5 h-5" /></div>
                                                                        <div className="flex-1 min-w-0">
                                                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate uppercase tracking-tighter">{msg.attachment.name}</p>
                                                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Mission Asset</p>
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

                            <div className="p-4 bg-white dark:bg-black border-t border-slate-100 dark:border-white/10 z-10 shrink-0">
                                <div className="max-w-4xl mx-auto flex items-end gap-4 bg-slate-50 dark:bg-white/5 p-3 rounded-[32px] border border-slate-100 dark:border-white/10 focus-within:ring-2 focus-within:ring-red-600/10 transition-all">
                                    <div className="flex items-center gap-1">
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button variant="ghost" size="icon" className="w-12 h-12 rounded-full text-slate-400 hover:text-red-600"><Smile className="w-6 h-6" /></Button>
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
                                                <Button variant="ghost" size="icon" className="w-12 h-12 rounded-full text-slate-400 hover:text-red-600"><Plus className="w-6 h-6" /></Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-56 p-3 rounded-3xl shadow-2xl border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900" side="top">
                                                <div className="space-y-1">
                                                    <input type="file" id="t-img-up" className="hidden" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFileUpload(file, 'image'); }} />
                                                    <input type="file" id="t-file-up" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFileUpload(file, 'file'); }} />
                                                    <button onClick={() => document.getElementById('t-img-up')?.click()} className="w-full flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-white/10 rounded-2xl text-[11px] font-bold uppercase tracking-widest text-slate-600 transition-all"><ImageIcon className="w-5 h-5 text-red-600" /> Photos</button>
                                                    <button onClick={() => document.getElementById('t-file-up')?.click()} className="w-full flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-white/10 rounded-2xl text-[11px] font-bold uppercase tracking-widest text-slate-600 transition-all"><Paperclip className="w-5 h-5 text-red-600" /> Files</button>
                                                </div>
                                            </PopoverContent>
                                        </Popover>
                                    </div>
                                    <Textarea 
                                        value={messageInput}
                                        onChange={(e) => setMessageInput(e.target.value)}
                                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                                        placeholder={`Broadcast to ${activeTeam?.name}...`} 
                                        className="flex-1 bg-transparent border-none focus-visible:ring-0 min-h-[48px] max-h-32 py-4 text-sm font-medium custom-scrollbar resize-none text-slate-900 dark:text-white"
                                    />
                                    <div className="flex items-center gap-2">
                                        <Button onClick={() => { if (!isRecording) startRecording(); else stopRecording(); }} size="icon" className={cn("w-12 h-12 rounded-full transition-all shadow-md", isRecording ? "bg-red-500 text-white animate-pulse" : "bg-white dark:bg-white/10 text-slate-400 hover:text-red-600")}><Mic className="w-5 h-5" /></Button>
                                        <Button onClick={handleSendMessage} disabled={!messageInput.trim()} className="w-12 h-12 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/30 active:scale-95 transition-all"><Send className="w-5 h-5" /></Button>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-white dark:bg-slate-950 font-outfit">
                            <div className="w-40 h-40 rounded-[48px] bg-red-50 dark:bg-red-600/5 flex items-center justify-center mb-10 relative">
                                <Users2 className="w-16 h-16 text-red-600/20" />
                                <div className="absolute -bottom-4 -right-4 w-12 h-12 rounded-2xl bg-red-600 flex items-center justify-center text-white shadow-xl shadow-red-600/30"><Target className="w-6 h-6" /></div>
                            </div>
                            <h3 className="text-4xl font-bold text-slate-900 dark:text-white mb-6">Strategic Command</h3>
                            <p className="text-slate-400 font-medium text-lg max-w-sm leading-relaxed">
                                Select a tactical squad from the left sidebar to synchronize operational communications.
                            </p>
                        </div>
                    )}
                </main>

                {/* 4. Squad Details Pane (Right) */}
                <AnimatePresence>
                    {showTeamInfo && activeTeam && (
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
                                    setShowTeamInfo(false);
                                }} 
                                className="absolute top-6 right-6 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 z-50"
                            ><X className="w-5 h-5 text-slate-400" /></Button>
                            <ScrollArea className="flex-1">
                                <div className="p-10 pt-16">
                                    <div className="flex flex-col items-center text-center mb-12">
                                        <div className="w-32 h-32 rounded-[32px] bg-slate-900 flex items-center justify-center text-white font-black text-3xl mb-8 shadow-2xl ring-4 ring-red-600/20 uppercase">
                                            {activeTeam.name.substring(0, 2)}
                                        </div>
                                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-2 uppercase tracking-tight">{activeTeam.name}</h3>
                                        <div className="px-4 py-1.5 bg-red-50 dark:bg-red-600/10 rounded-full">
                                            <span className="text-[11px] font-bold text-red-600 dark:text-red-400 uppercase tracking-widest">Active Unit</span>
                                        </div>
                                    </div>

                                    <div className="space-y-10">
                                        <div>
                                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mb-6">Mission Briefing</h4>
                                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed italic bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-slate-100 dark:border-slate-800">
                                                {activeTeam.description || "No operational brief provided for this unit."}
                                            </p>
                                        </div>

                                        <div>
                                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mb-6">Unit Roster</h4>
                                            <div className="space-y-4">
                                                {allUsers.filter(u => activeTeam.members?.includes(u.id)).map(member => (
                                                    <div key={member.id} className="flex items-center gap-4 p-4 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all border border-transparent hover:border-slate-100 dark:hover:border-slate-800">
                                                        <div className="relative">
                                                            <Avatar className="w-12 h-12 shadow-md">
                                                                <div className="w-full h-full flex items-center justify-center text-white font-bold text-xs" style={{ backgroundColor: member.color }}>{member.initials}</div>
                                                            </Avatar>
                                                            {onlineUsers.includes(String(member.id)) && <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-red-600 border-2 border-white dark:border-black rounded-full" />}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-bold text-slate-800 dark:text-white uppercase truncate">{member.name}</p>
                                                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{member.role}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="p-8 bg-red-600 rounded-[40px] text-white shadow-2xl shadow-red-600/40 relative overflow-hidden group">
                                            <Shield className="w-20 h-20 absolute -bottom-4 -right-4 opacity-10 group-hover:scale-110 transition-transform" />
                                            <h4 className="text-lg font-bold mb-2 flex items-center gap-2"><Clock className="w-5 h-5" /> Active Protocol</h4>
                                            <p className="text-[11px] font-medium opacity-80 leading-relaxed uppercase tracking-wider">Unit communications are logged for strategic review and archived for 90 cycles.</p>
                                        </div>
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

export default TeamsPage;
