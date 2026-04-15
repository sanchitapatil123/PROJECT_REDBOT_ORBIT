import React, { useState, useReducer, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Users, Plus, Check, Search, MessageSquare, 
    Paperclip, Image, Video, Send, MoreHorizontal
} from 'lucide-react';
import { 
    User, Team, Message, mockUsers, initialTeams, 
    initialMessages, teamsReducer, messagesReducer 
} from '@/store/TeamsReducers';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { io, Socket } from 'socket.io-client';
import { toast } from 'sonner';

const SOCKET_URL = "http://localhost:5000";

const TeamsPage = () => {
    const { user: authUser, role: authRole, profile: authProfile, token } = useAuth();
    const [teamsState, dispatchTeams] = useReducer(teamsReducer, []);
    const [messagesState, dispatchMessages] = useReducer(messagesReducer, initialMessages);
    const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
    const [messageInput, setMessageInput] = useState("");
    const [socket, setSocket] = useState<Socket | null>(null);
    const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    
    // Create Team Form
    const [newTeamName, setNewTeamName] = useState('');
    const [newTeamDesc, setNewTeamDesc] = useState('');
    const [selectedTeamMembers, setSelectedTeamMembers] = useState<string[]>([]);
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            if (!token) return;
            try {
                // Fetch Profiles
                const profRes = await fetch('http://localhost:5000/api/settings/profiles', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const profData = await profRes.json();
                if (Array.isArray(profData)) {
                    const formatted = profData.map(u => ({
                        id: u.user_id,
                        name: u.full_name,
                        initials: u.full_name.split(' ').map(n => n[0]).join('').toUpperCase(),
                        role: u.role,
                        color: roleColors[u.role] || '#666',
                        online: false
                    }));
                    setAllUsers(formatted);
                }

                // Fetch Teams
                const teamsRes = await fetch('http://localhost:5000/api/teams', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const teamsData = await teamsRes.json();
                if (Array.isArray(teamsData)) {
                    dispatchTeams({ type: 'SET_TEAMS', teams: teamsData });
                }
            } catch (err) { console.error('Failed to fetch teams/profiles', err); }
        };
        fetchData();
    }, [token]);

    const roleColors: any = { admin: '#C8102E', team_leader: '#1B1F3B', senior: '#2D3748', junior: '#4A5568', intern: '#718096' };

    const currentUser: User = {
        id: authUser?.id || 'demo',
        name: authProfile?.full_name || 'User',
        initials: (authProfile?.full_name || 'U').charAt(0).toUpperCase(),
        role: (authRole as any) || 'junior',
        color: '#C8102E',
        online: true
    };

    useEffect(() => {
        const newSocket = io(SOCKET_URL);
        setSocket(newSocket);
        if (authUser?.id) newSocket.emit('register', authUser.id);
        
        newSocket.on('online_users', (users) => setOnlineUsers(users));

        newSocket.on('receive_message', (data) => {
            console.log('[REALTIME] Received team message:', data);
            if (data.teamId && data.senderId !== authUser?.id) { // Avoid duplicate for self
                dispatchMessages({ type: 'ADD_MESSAGE', chatId: data.teamId, message: data });
            }
        });

        newSocket.on('new_team_added', (team) => {
            dispatchTeams({ type: 'ADD_TEAM', team });
            toast.info(`New Team Module: ${team.name}`);
        });

        return () => { newSocket.close(); };
    }, [authUser]);

    // Role-based room joining and history fetching
    useEffect(() => {
        if (!socket || !selectedTeamId) return;

        // 1. Join the team's secure socket room
        console.log(`[TEAMS] Joining secure room: team_${selectedTeamId}`);
        socket.emit('join_team', selectedTeamId);

        // 2. Fetch historical messages (last 24h/saved)
        const fetchHistory = async () => {
            try {
                const res = await fetch(`http://localhost:5000/api/chat-realtime/team/${selectedTeamId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (Array.isArray(data)) {
                    const formatted = data.map(m => ({
                        id: m.id,
                        senderId: m.sender_id,
                        senderName: m.senderName,
                        senderAvatar: m.senderAvatar,
                        teamId: m.team_id,
                        content: m.content,
                        createdAt: new Date(m.created_at).getTime(),
                        saved: m.is_saved === 1,
                        type: m.type || 'text'
                    }));
                    dispatchMessages({ type: 'SET_MESSAGES', chatId: selectedTeamId, messages: formatted });
                }
            } catch (err) { console.error('Failed to fetch team history', err); }
        };
        fetchHistory();

        // 3. Cleanup: Leave room on unmount or switch
        return () => {
            console.log(`[TEAMS] Leaving room: team_${selectedTeamId}`);
            socket.emit('leave_team', selectedTeamId);
        };
    }, [socket, selectedTeamId, token]);

    const activeTeam = useMemo(() => teamsState.find(t => t.id === selectedTeamId), [teamsState, selectedTeamId]);
    const canCreate = authRole === 'admin' || authRole === 'team_leader';
    const isMember = (team: Team) => team.members.includes(currentUser.id);

    const handleSendMessage = () => {
        if (!messageInput.trim() || !selectedTeamId) return;
        
        const msgId = `m-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const msg: Message = {
            id: msgId,
            senderId: currentUser.id,
            senderName: currentUser.name,
            senderAvatar: authProfile?.avatar_url || '',
            teamId: selectedTeamId,
            content: messageInput,
            createdAt: Date.now(),
            saved: false,
            type: 'text'
        };

        dispatchMessages({ type: 'ADD_MESSAGE', chatId: selectedTeamId, message: msg });
        socket?.emit('send_message', msg);
        setMessageInput("");
    };

    const handleChatFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video' | 'file') => {
        const file = e.target.files?.[0];
        if (!file || !selectedTeamId) return;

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
                const msg: Message = {
                    id: Date.now().toString(),
                    senderId: currentUser.id,
                    senderName: currentUser.name,
                    senderAvatar: authProfile?.avatar_url || '',
                    teamId: selectedTeamId,
                    content: `Shared ${type}: ${file.name}`,
                    createdAt: Date.now(),
                    saved: false,
                    type: type,
                    attachment: { name: file.name, url: data.url }
                };
                dispatchMessages({ type: 'ADD_MESSAGE', chatId: selectedTeamId, message: msg });
                socket?.emit('send_message', msg);
                toast.success(`${type.toUpperCase()} Broadcasted Successfully`);
            }
        } catch (err) {
            toast.error("File upload failed");
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="flex h-full bg-white rounded-3xl overflow-hidden border border-sidebar-border shadow-2xl">
            {/* Left: Team List */}
            <aside className="w-80 flex-shrink-0 bg-gray-50/50 border-r border-gray-100 flex flex-col">
                <div className="p-6 border-b border-gray-100 bg-white">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-black text-gray-900 uppercase tracking-tighter">Teams</h2>
                        {canCreate && (
                            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button size="icon" className="bg-[#C8102E] hover:bg-[#A60D26] text-white rounded-xl shadow-lg shadow-red-500/20"><Plus className="w-5 h-5" /></Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-md bg-white border-none shadow-2xl rounded-3xl">
                                    <DialogHeader>
                                        <DialogTitle className="text-xl font-black text-gray-900 uppercase tracking-tighter">Collaborative Unit Launch</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 py-4">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Team Identity</label>
                                            <Input value={newTeamName} onChange={e => setNewTeamName(e.target.value)} placeholder="e.g. Design Ops" className="h-11 border-gray-100 rounded-xl font-bold" />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Mission Brief</label>
                                            <Textarea value={newTeamDesc} onChange={e => setNewTeamDesc(e.target.value)} placeholder="Objectives of this group..." className="border-gray-100 rounded-xl font-medium" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Mobilize Members</label>
                                            <div className="max-h-[150px] overflow-y-auto border border-gray-50 rounded-2xl p-2 space-y-1 bg-gray-50/50">
                                                {allUsers.filter(u => u.id !== currentUser.id).map(u => (
                                                    <div key={u.id} className="flex items-center gap-3 p-2.5 hover:bg-white rounded-xl cursor-pointer transition-all" onClick={() => {
                                                        setSelectedTeamMembers(prev => prev.includes(u.id) ? prev.filter(id => id !== u.id) : [...prev, u.id]);
                                                    }}>
                                                        <div className={cn("w-4 h-4 rounded-lg border-2 flex items-center justify-center transition-all", selectedTeamMembers.includes(u.id) ? "bg-[#C8102E] border-[#C8102E]" : "border-gray-200 bg-white")}>
                                                            {selectedTeamMembers.includes(u.id) && <Check className="w-3 h-3 text-white stroke-[4]" />}
                                                        </div>
                                                        <span className="text-xs font-bold text-gray-700">{u.name}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        <Button 
                                            className="w-full h-12 bg-[#C8102E] hover:bg-[#A60D26] text-white font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-red-500/20"
                                            onClick={async () => {
                                                if (!newTeamName.trim()) return;
                                                try {
                                                    const res = await fetch('http://localhost:5000/api/teams', {
                                                        method: 'POST',
                                                        headers: { 
                                                            'Content-Type': 'application/json',
                                                            'Authorization': `Bearer ${token}`
                                                        },
                                                        body: JSON.stringify({
                                                            name: newTeamName,
                                                            description: newTeamDesc,
                                                            user_ids: selectedTeamMembers
                                                        })
                                                    });
                                                    const team = await res.json();
                                                    if (team.id) {
                                                        const fullTeam = { ...team, members: [currentUser.id, ...selectedTeamMembers], color: '#C8102E' };
                                                        dispatchTeams({ type: 'ADD_TEAM', team: fullTeam });
                                                        socket?.emit('team_created', fullTeam);
                                                        setNewTeamName(''); setNewTeamDesc(''); setSelectedTeamMembers([]);
                                                        setIsCreateDialogOpen(false);
                                                        toast.success("Collaborative Unit Activated");
                                                    }
                                                } catch (err) {
                                                    console.error('Failed to create team', err);
                                                }
                                            }}
                                        >
                                            Initiate Module
                                        </Button>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        )}
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input placeholder="Find colleagues..." className="pl-10 bg-gray-50 border-none h-11 rounded-xl font-medium" />
                    </div>
                </div>
                <ScrollArea className="flex-1">
                    <div className="p-3 space-y-1">
                        {teamsState.filter(isMember).map(team => (
                            <button 
                                key={team.id}
                                onClick={() => setSelectedTeamId(team.id)}
                                className={cn(
                                    "w-full flex items-center gap-4 p-4 rounded-2xl text-left transition-all group",
                                    selectedTeamId === team.id ? "bg-white shadow-xl ring-1 ring-gray-100" : "hover:bg-white/50"
                                )}
                            >
                                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-lg" style={{ backgroundColor: team.color }}>
                                    {team.name.charAt(0)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-black text-gray-900 truncate uppercase tracking-tight">{team.name}</h4>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{team.members.length} Members Active</p>
                                </div>
                            </button>
                        ))}
                    </div>
                </ScrollArea>
            </aside>

            {/* Middle: Team Discussion Area */}
            <main className="flex-1 flex flex-col bg-white">
                {selectedTeamId ? (
                    <>
                        <header className="h-20 flex-shrink-0 flex items-center justify-between px-8 border-b border-gray-50">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl bg-[#C8102E] flex items-center justify-center text-white font-black text-sm">
                                    {activeTeam?.name.charAt(0)}
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-lg font-black text-gray-900 uppercase tracking-tighter">{activeTeam?.name}</h3>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em]">{activeTeam?.members.length} Secure Lines</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {canCreate && (
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <Button variant="ghost" size="sm" className="text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-primary">Edit Unit</Button>
                                        </DialogTrigger>
                                        <DialogContent className="sm:max-w-md bg-white border-none shadow-2xl rounded-3xl">
                                            <DialogHeader>
                                                <DialogTitle className="text-xl font-black text-gray-900 uppercase tracking-tighter">Modify Collaborative Unit</DialogTitle>
                                            </DialogHeader>
                                            <div className="space-y-4 py-4">
                                                <Input defaultValue={activeTeam?.name} id="edit-team-name" placeholder="Team Name" className="rounded-xl font-bold" />
                                                <Textarea defaultValue={activeTeam?.description} id="edit-team-desc" placeholder="Mission Brief" className="rounded-xl font-medium" />
                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Update Roster</label>
                                                    <div className="max-h-[150px] overflow-y-auto border border-gray-50 rounded-2xl p-2 space-y-1 bg-gray-50/50">
                                                        {allUsers.map(u => (
                                                            <div key={u.id} className="flex items-center gap-3 p-2.5 hover:bg-white rounded-xl cursor-pointer">
                                                                <input 
                                                                    type="checkbox" 
                                                                    className="w-4 h-4 rounded border-gray-300 text-[#C8102E] focus:ring-[#C8102E]"
                                                                    defaultChecked={activeTeam?.members.includes(u.id)}
                                                                    id={`edit-member-${u.id}`}
                                                                />
                                                                <span className="text-xs font-bold text-gray-700">{u.name}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                                <Button 
                                                    className="w-full h-12 bg-[#1B1F3B] hover:bg-black text-white font-black uppercase tracking-widest rounded-2xl"
                                                    onClick={async () => {
                                                        const name = (document.getElementById('edit-team-name') as HTMLInputElement).value;
                                                        const desc = (document.getElementById('edit-team-desc') as HTMLTextAreaElement).value;
                                                        const checked = allUsers.filter(u => (document.getElementById(`edit-member-${u.id}`) as HTMLInputElement)?.checked).map(u => u.id);
                                                        
                                                        try {
                                                            await fetch(`http://localhost:5000/api/teams/${activeTeam?.id}`, {
                                                                method: 'PUT',
                                                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                                                body: JSON.stringify({ name, description: desc, user_ids: checked })
                                                            });
                                                            toast.success("Unit Synchronized Successfully");
                                                            window.location.reload();
                                                        } catch (err) {}
                                                    }}
                                                >
                                                    Update Parameters
                                                </Button>
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                )}
                                <Button variant="ghost" size="icon" className="text-gray-400 hover:text-[#C8102E] rounded-xl"><MoreHorizontal className="w-5 h-5" /></Button>
                            </div>
                        </header>

                        <ScrollArea className="flex-1 p-8">
                            <div className="space-y-8 max-w-4xl mx-auto">
                                {(messagesState[selectedTeamId] || []).map(msg => {
                                    const sender = allUsers.find(u => u.id === msg.senderId);
                                    const isMine = msg.senderId === currentUser.id;
                                    const senderName = msg.senderName || sender?.name || 'Unknown User';
                                    const senderInitials = (senderName).split(' ').map(n => n[0]).join('').toUpperCase();
                                    const senderColor = sender?.color || '#C8102E';
                                    
                                    return (
                                        <div key={msg.id} className={cn("flex gap-4 max-w-[80%]", isMine ? "ml-auto flex-row-reverse" : "")}>
                                            <Avatar className="w-8 h-8 flex-shrink-0">
                                                <div className="w-full h-full flex items-center justify-center text-white font-bold text-[10px]" style={{ backgroundColor: senderColor }}>{senderInitials}</div>
                                            </Avatar>
                                            <div className={cn("space-y-2", isMine ? "items-end text-right" : "")}>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-[10px] font-black text-gray-900 uppercase tracking-tighter">{senderName}</span>
                                                    <span className="text-[9px] text-gray-400 font-bold">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                </div>
                                                <div className={cn(
                                                    "px-5 py-4 rounded-2xl text-sm font-medium shadow-sm",
                                                    isMine ? "bg-[#C8102E] text-white rounded-tr-none" : "bg-gray-100 text-gray-900 rounded-tl-none"
                                                )}>
                                                    {msg.content}
                                                    {msg.attachment && (
                                                        <div className="mt-4 p-3 bg-white/10 rounded-xl border border-white/10 backdrop-blur-sm overflow-hidden">
                                                            {msg.type === 'image' ? (
                                                                <img src={msg.attachment.url} alt="Shared" className="max-w-full h-auto rounded-lg shadow-2xl" />
                                                            ) : msg.type === 'video' ? (
                                                                <video src={msg.attachment.url} controls className="max-w-full rounded-lg shadow-2xl" />
                                                            ) : (
                                                                <div className="flex items-center gap-3">
                                                                    <div className="w-10 h-10 bg-white/20 flex items-center justify-center rounded-xl font-black text-[10px]">DOC</div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-[10px] font-black truncate">{msg.attachment.name}</p>
                                                                    </div>
                                                                </div>
                                                            )}
                                                            <a 
                                                                href={msg.attachment.url} 
                                                                download={msg.attachment.name} 
                                                                target="_blank" 
                                                                rel="noreferrer"
                                                                className="mt-3 flex items-center justify-center gap-2 w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all"
                                                            >
                                                                Download <Paperclip className="w-3 h-3" />
                                                            </a>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </ScrollArea>

                        <div className="p-8 border-t border-gray-50">
                            <div className="max-w-4xl mx-auto bg-gray-50 rounded-2xl p-2 flex flex-col border border-gray-100 shadow-inner">
                                <Textarea 
                                    value={messageInput}
                                    onChange={e => setMessageInput(e.target.value)}
                                    placeholder={`Post update to ${activeTeam?.name}...`} 
                                    className="border-none bg-transparent focus-visible:ring-0 min-h-[60px] h-[60px] resize-none font-medium text-sm" 
                                />
                                <div className="flex items-center justify-between px-3 py-2 border-t border-gray-200/50 mt-2">
                                    <div className="flex items-center gap-1">
                                        <input type="file" id="chat-file-upload" className="hidden" onChange={(e) => handleChatFileUpload(e, 'file')} />
                                        <input type="file" id="chat-img-upload" className="hidden" accept="image/*" onChange={(e) => handleChatFileUpload(e, 'image')} />
                                        <input type="file" id="chat-vid-upload" className="hidden" accept="video/*" onChange={(e) => handleChatFileUpload(e, 'video')} />
                                        
                                        <Button 
                                            size="icon" variant="ghost" className="w-10 h-10 text-gray-400 hover:text-red-600 rounded-xl"
                                            onClick={() => document.getElementById('chat-file-upload')?.click()}
                                            disabled={isUploading}
                                        ><Paperclip className={cn("w-5 h-5", isUploading && "animate-spin")} /></Button>
                                        <Button 
                                            size="icon" variant="ghost" className="w-10 h-10 text-gray-400 hover:text-red-600 rounded-xl"
                                            onClick={() => document.getElementById('chat-img-upload')?.click()}
                                        ><Image className="w-5 h-5" /></Button>
                                        <Button 
                                            size="icon" variant="ghost" className="w-10 h-10 text-gray-400 hover:text-red-600 rounded-xl"
                                            onClick={() => document.getElementById('chat-vid-upload')?.click()}
                                        ><Video className="w-5 h-5" /></Button>
                                    </div>
                                    <Button 
                                        onClick={handleSendMessage}
                                        disabled={!messageInput.trim()}
                                        className="bg-[#C8102E] hover:bg-[#A60D26] text-white rounded-xl h-10 px-6 font-black uppercase text-xs tracking-[0.2em] shadow-xl shadow-red-500/20"
                                    >
                                        Broadcast <Send className="w-4 h-4 ml-2" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
                        <div className="w-24 h-24 rounded-full bg-gray-50 flex items-center justify-center mb-6 border-4 border-white shadow-xl">
                            <Users className="w-10 h-10 text-gray-200" />
                        </div>
                        <h3 className="text-2xl font-black text-gray-900 uppercase tracking-tighter mb-2">Team Hub</h3>
                        <p className="text-sm text-gray-400 font-bold uppercase tracking-widest max-w-[280px]">Select a secure operational module from the left to start group syncing.</p>
                    </div>
                )}
            </main>

            {/* Right: Operational Member Sidebar */}
            <aside className="w-72 bg-gray-50/50 border-l border-gray-100 p-8 hidden xl:block">
                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] mb-8">Unit Members</h4>
                <div className="space-y-6">
                    {activeTeam ? allUsers.filter(u => activeTeam.members.includes(u.id)).map(member => (
                        <div key={member.id} className="flex items-center gap-4">
                            <div className="relative">
                                <Avatar className="w-10 h-10 border-2 border-white shadow-sm">
                                    <div className="w-full h-full flex items-center justify-center text-white font-bold text-xs" style={{ backgroundColor: member.color }}>{member.initials}</div>
                                </Avatar>
                                {onlineUsers.includes(member.id) && <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full" />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-black text-gray-900 truncate uppercase mt-0.5">{member.name}</p>
                                <p className={cn("text-[9px] font-black uppercase tracking-widest leading-none", onlineUsers.includes(member.id) ? "text-green-500" : "text-black")}>
                                    {onlineUsers.includes(member.id) ? "Online" : "Offline"}
                                </p>
                            </div>
                        </div>
                    )) : (
                        <p className="text-[9px] text-gray-400 font-black uppercase tracking-widest text-center py-10 italic">Select a team to view unit roster</p>
                    )}
                </div>
            </aside>
        </div>
    );
};

export default TeamsPage;
