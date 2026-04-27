import React, { useState, useReducer, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    UserCircle, Circle, MoreHorizontal, Settings, LogOut,
    AlertCircle, Clock, Save, Home, CalendarDays, ListChecks, Bell, Newspaper, Loader2
} from 'lucide-react';
import { Role, User, Message, Team, Project, Phase, mockUsers, initialMessages, initialTeams, initialProjects, messagesReducer, teamsReducer, projectsReducer } from '../store/TeamsReducers';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { formatDistanceToNow } from 'date-fns';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = "http://localhost:5000";

const TeamsLayout = () => {
    const navigate = useNavigate();
    const { user: authUser, role: authRole, profile: authProfile } = useAuth();
    const [activeTab, setActiveTab] = useState<'chat' | 'teams' | 'projects'>('chat');
    const [remindTime, setRemindTime] = useState("");
    const [messageInput, setMessageInput] = useState("");
    const [uploading, setUploading] = useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const [pendingFile, setPendingFile] = useState<File | null>(null);

    // Form States
    const [newTeamName, setNewTeamName] = useState('');
    const [newTeamDesc, setNewTeamDesc] = useState('');
    const [selectedTeamMembers, setSelectedTeamMembers] = useState<string[]>([]);
    
    const [newProjTitle, setNewProjTitle] = useState('');
    const [newProjDesc, setNewProjDesc] = useState('');
    const [newProjTeam, setNewProjTeam] = useState('');
    const [newProjStart, setNewProjStart] = useState('');
    const [newProjEnd, setNewProjEnd] = useState('');
    const [newProjPhases, setNewProjPhases] = useState<Partial<Phase>[]>([{ name: '', desc: '', assigneeId: '', start: '', end: '', status: 'pending' }]);

    // Map internal state to real auth
    const [currentUser, setCurrentUser] = useState<User>({
        id: authUser?.id || 'demo',
        name: authProfile?.full_name || 'Demo User',
        initials: (authProfile?.full_name || 'D').charAt(0).toUpperCase(),
        role: (authRole as any) || 'junior',
        color: '#C8102E',
        online: true
    });

    // Update currentUser when auth data arrives
    useEffect(() => {
        if (authUser?.id && authRole) {
            setCurrentUser({
                id: authUser.id,
                name: authProfile?.full_name || authUser.email.split('@')[0],
                initials: (authProfile?.full_name || 'U').charAt(0).toUpperCase(),
                role: (authRole as any),
                color: authRole === 'admin' ? '#C8102E' : authRole === 'team_leader' ? '#0078D4' : '#1B1F3B',
                online: true
            });
        }
    }, [authUser, authRole, authProfile]);

    const [socket, setSocket] = useState<Socket | null>(null);
    const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

    useEffect(() => {
        const newSocket = io(SOCKET_URL);
        setSocket(newSocket);

        if (authUser?.id) {
            newSocket.emit('register', authUser.id);
        }

        newSocket.on('online_users', (users) => setOnlineUsers(users));

        newSocket.on('receive_message', (data) => {
            dispatchMessages({ type: 'ADD_MESSAGE', chatId: data.teamId || data.senderId, message: data });
        });

        newSocket.on('project_phase_updated', (data) => {
            dispatchProjects({ type: 'TOGGLE_PHASE', projectId: data.projectId, phaseId: data.phaseId });
        });

        newSocket.on('new_team_added', (team) => {
            dispatchTeams({ type: 'ADD_TEAM', team });
        });

        return () => {
            newSocket.close();
        };
    }, [authUser]);

    const [messagesState, dispatchMessages] = useReducer(messagesReducer, initialMessages);
    const [teamsState, dispatchTeams] = useReducer(teamsReducer, initialTeams);
    const [projectsState, dispatchProjects] = useReducer(projectsReducer, initialProjects);
    
    const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
    const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSavedOnly, setIsSavedOnly] = useState(false);

    // Helpers
    const canCreate = (user: User) => user.role === 'admin' || user.role === 'team_leader';
    const isMember = (team: Team, userId: string) => team.members.includes(userId);

    // Filtering logic for 24h disappearing messages
    const getVisibleMessages = (chatId: string) => {
        const msgs = messagesState[chatId] || [];
        return msgs.filter(m => {
            const isWithin24h = (Date.now() - m.createdAt) < 86400000;
            const matchesSaved = isSavedOnly ? m.saved : true;
            return (m.saved || isWithin24h) && matchesSaved;
        });
    };

    const activeTeam = useMemo(() => teamsState.find(t => t.id === selectedTeamId), [teamsState, selectedTeamId]);
    const activeProject = useMemo(() => projectsState.find(p => p.id === selectedProjectId), [projectsState, selectedProjectId]);

    return (
        <div className="flex h-screen w-full overflow-hidden bg-white font-sans text-gray-900 border-t border-gray-100">
            {/* 1. Icon Sidebar (60px) */}
            <aside className="w-[68px] flex-shrink-0 bg-[#1B1F3B] flex flex-col items-center py-6 border-r border-gray-100">
                <div className="mb-8 w-10 h-10 bg-[#C8102E] rounded-xl flex items-center justify-center text-white font-black text-xl shadow-lg ring-4 ring-[#C8102E]/20">
                    O
                </div>
                
                <nav className="flex-1 flex flex-col gap-4 overflow-y-auto w-full items-center no-scrollbar">
                    {[
                        { id: 'chat', icon: MessageSquare, label: 'Chat' },
                        { id: 'teams', icon: Users, label: 'Teams' },
                        { id: 'projects', icon: FolderKanban, label: 'Projects' },
                        { id: 'home', icon: Home, label: 'Home' },
                        { id: 'calendar', icon: CalendarDays, label: 'Calendar' },
                        { id: 'tasks', icon: ListChecks, label: 'Tasks' },
                        { id: 'notifications', icon: Bell, label: 'Notifications' },
                        { id: 'news', icon: Newspaper, label: 'News' }
                    ].map(tab => (
                        <button 
                            key={tab.id}
                            onClick={() => {
                                if (['home', 'calendar', 'tasks', 'notifications', 'news'].includes(tab.id)) {
                                    navigate(`/${currentUser.role}/${tab.id}`);
                                } else {
                                    setActiveTab(tab.id as any);
                                }
                            }}
                            className={cn(
                                "relative w-11 h-11 rounded-xl flex items-center justify-center transition-all group shrink-0",
                                activeTab === tab.id ? "bg-[#C8102E] text-white shadow-md shadow-[#C8102E]/40" : "text-gray-400 hover:text-white hover:bg-white/10"
                            )}
                        >
                            <tab.icon className="w-5 h-5" />
                            <span className="absolute left-[64px] bg-black text-white text-[9px] font-black px-2 py-1.5 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity uppercase tracking-widest z-50 whitespace-nowrap shadow-xl">
                                {tab.label}
                            </span>
                        </button>
                    ))}
                </nav>

                <div className="mt-auto flex flex-col items-center gap-4 px-2">
                    {/* Role Switcher Demo */}
                    <div className="relative group cursor-pointer" onClick={() => {
                        const nextIdx = (mockUsers.findIndex(u => u.id === currentUser.id) + 1) % mockUsers.length;
                        setCurrentUser(mockUsers[nextIdx]);
                    }}>
                        <Avatar className="w-10 h-10 border-2 border-white/20 shadow-lg">
                            <div className="w-full h-full flex items-center justify-center font-bold text-white uppercase text-xs" style={{ backgroundColor: currentUser.color }}>
                                {currentUser.initials}
                            </div>
                        </Avatar>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-[#1B1F3B] rounded-full" />
                        <div className="absolute left-[64px] bottom-0 bg-white border border-gray-200 p-2 rounded-lg shadow-2xl opacity-0 group-hover:opacity-100 w-[180px] transition-all z-50">
                            <p className="text-xs font-black text-gray-900 uppercase tracking-tighter mb-1">{currentUser.name}</p>
                            <Badge className="bg-[#C8102E] text-white text-[9px] uppercase border-none h-4 px-1.5">{currentUser.role.replace('_', ' ')}</Badge>
                            <p className="text-[9px] text-gray-400 mt-2 font-bold uppercase tracking-widest">Click to Switch Role (Demo)</p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* 2. Context Panel (240px) */}
            <aside className="w-[300px] flex-shrink-0 bg-[#F3F2F1] border-r border-[#EDEBE9] flex flex-col">
                <header className="p-5 border-b border-[#EDEBE9] bg-white">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-black text-gray-900 uppercase tracking-tighter">
                            {activeTab}
                        </h2>
                        {activeTab === 'chat' && (
                            <button 
                                onClick={() => setIsSavedOnly(!isSavedOnly)}
                                className={cn("p-1.5 rounded-lg transition-colors", isSavedOnly ? "bg-[#C8102E]/10 text-[#C8102E]" : "text-gray-400 hover:bg-gray-100")}
                            >
                                <Star className={cn("w-4 h-4", isSavedOnly && "fill-current")} />
                            </button>
                        )}
                        {activeTab === 'teams' && canCreate(currentUser) && (
                            <Dialog>
                                <DialogTrigger asChild>
                                    <button className="bg-[#C8102E] text-white p-1.5 rounded-lg shadow-sm hover:scale-105 transition-transform"><Plus className="w-4 h-4" /></button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-md bg-white border-none shadow-2xl rounded-2xl">
                                    <DialogHeader>
                                        <DialogTitle className="text-xl font-black text-gray-900 uppercase tracking-tighter">Create New Team</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 py-4">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Team Name</label>
                                            <Input value={newTeamName} onChange={e => setNewTeamName(e.target.value)} placeholder="e.g. Frontend Squad" className="h-11 border-gray-200 rounded-xl font-bold" />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Description</label>
                                            <Textarea value={newTeamDesc} onChange={e => setNewTeamDesc(e.target.value)} placeholder="What is this team for?" className="border-gray-200 rounded-xl font-medium" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Assign Members</label>
                                            <div className="max-h-[150px] overflow-y-auto border border-gray-100 rounded-xl p-2 space-y-1 bg-gray-50/50">
                                                {mockUsers.filter(u => u.id !== currentUser.id).map(u => (
                                                    <div key={u.id} className="flex items-center gap-3 p-2 hover:bg-white rounded-lg cursor-pointer transition-all" onClick={() => {
                                                        setSelectedTeamMembers(prev => prev.includes(u.id) ? prev.filter(id => id !== u.id) : [...prev, u.id]);
                                                    }}>
                                                        <div className={cn("w-4 h-4 rounded border-2 flex items-center justify-center transition-all", selectedTeamMembers.includes(u.id) ? "bg-[#C8102E] border-[#C8102E]" : "border-gray-300 bg-white")}>
                                                            {selectedTeamMembers.includes(u.id) && <Check className="w-3 h-3 text-white stroke-[4]" />}
                                                        </div>
                                                        <span className="text-xs font-bold text-gray-700">{u.name}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        <Button 
                                            className="w-full h-12 bg-[#C8102E] hover:bg-[#A60D26] text-white font-black uppercase tracking-widest rounded-xl shadow-lg shadow-[#C8102E]/20"
                                            onClick={() => {
                                                dispatchTeams({ type: 'ADD_TEAM', team: { id: `t${Date.now()}`, name: newTeamName, description: newTeamDesc, members: [currentUser.id, ...selectedTeamMembers], color: '#C8102E' } });
                                                setNewTeamName(''); setNewTeamDesc(''); setSelectedTeamMembers([]);
                                            }}
                                        >
                                            Establish Team
                                        </Button>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        )}
                        {activeTab === 'projects' && canCreate(currentUser) && (
                            <Dialog>
                                <DialogTrigger asChild>
                                    <button className="bg-[#C8102E] text-white p-1.5 rounded-lg shadow-sm hover:scale-105 transition-transform"><Plus className="w-4 h-4" /></button>
                                </DialogTrigger>
                                <DialogContent className="max-w-2xl bg-white border-none shadow-2xl rounded-2xl max-h-[90vh] overflow-y-auto">
                                    <DialogHeader>
                                        <DialogTitle className="text-xl font-black text-gray-900 uppercase tracking-tighter">Strategic Roadmap Planning</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-6 py-4">
                                        <div className="grid grid-cols-2 gap-6">
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Project Title</label>
                                                <Input value={newProjTitle} onChange={e => setNewProjTitle(e.target.value)} className="h-11 border-gray-200 rounded-xl font-bold" />
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Assigned Team</label>
                                                <select className="w-full h-11 px-3 border border-gray-200 rounded-xl font-bold text-sm bg-white" value={newProjTeam} onChange={e => setNewProjTeam(e.target.value)}>
                                                    <option value="">Select a team</option>
                                                    {teamsState.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Strategic Description</label>
                                            <Textarea value={newProjDesc} onChange={e => setNewProjDesc(e.target.value)} className="border-gray-200 rounded-xl font-medium" />
                                        </div>
                                        
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between">
                                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Roadmap Phases</label>
                                                <Button variant="ghost" size="sm" className="text-[10px] font-black text-[#C8102E]" onClick={() => setNewProjPhases([...newProjPhases, { name: '', desc: '', assigneeId: '', start: '', end: '', status: 'pending' }])}>+ ADD PHASE</Button>
                                            </div>
                                            <div className="space-y-3">
                                                {newProjPhases.map((phase, i) => (
                                                    <div key={i} className="p-4 bg-gray-50 border border-gray-100 rounded-2xl relative space-y-3">
                                                        <input 
                                                            placeholder={`Phase ${i + 1} Name`} 
                                                            className="w-full bg-transparent font-black uppercase tracking-tighter text-gray-900 border-none p-0 focus:ring-0 placeholder:text-gray-300" 
                                                            value={phase.name}
                                                            onChange={e => {
                                                                const updated = [...newProjPhases];
                                                                updated[i].name = e.target.value;
                                                                setNewProjPhases(updated);
                                                            }}
                                                        />
                                                        <div className="grid grid-cols-3 gap-3">
                                                            <div className="space-y-1">
                                                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Assignee</span>
                                                                <select className="w-full text-[10px] font-bold border-none bg-white rounded-lg p-1.5" value={phase.assigneeId} onChange={e => {
                                                                    const updated = [...newProjPhases];
                                                                    updated[i].assigneeId = e.target.value;
                                                                    setNewProjPhases(updated);
                                                                }}>
                                                                    {mockUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                                                                </select>
                                                            </div>
                                                            <div className="space-y-1">
                                                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Start</span>
                                                                <input className="w-full text-[10px] font-bold border-none bg-white rounded-lg p-1.5" placeholder="e.g. Jan W1" value={phase.start} onChange={e => {
                                                                    const updated = [...newProjPhases];
                                                                    updated[i].start = e.target.value;
                                                                    setNewProjPhases(updated);
                                                                }} />
                                                            </div>
                                                            <div className="space-y-1">
                                                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">End</span>
                                                                <input className="w-full text-[10px] font-bold border-none bg-white rounded-lg p-1.5" placeholder="e.g. Mar W4" value={phase.end} onChange={e => {
                                                                    const updated = [...newProjPhases];
                                                                    updated[i].end = e.target.value;
                                                                    setNewProjPhases(updated);
                                                                }} />
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <Button 
                                            className="w-full h-12 bg-[#C8102E] hover:bg-[#A60D26] text-white font-black uppercase tracking-widest rounded-xl shadow-lg"
                                            onClick={() => {
                                                dispatchProjects({ 
                                                    type: 'ADD_PROJECT', 
                                                    project: { 
                                                        id: `p${Date.now()}`, 
                                                        title: newProjTitle, 
                                                        description: newProjDesc, 
                                                        teamId: newProjTeam, 
                                                        startDate: 'TBD', 
                                                        endDate: 'TBD', 
                                                        phases: newProjPhases.map((ph, idx) => ({ ...ph, id: `ph${idx}`, status: 'pending' })) as Phase[]
                                                    } 
                                                });
                                                setNewProjTitle(''); setNewProjDesc(''); setNewProjTeam(''); setNewProjPhases([{ name: '', desc: '', assigneeId: '', start: '', end: '', status: 'pending' }]);
                                            }}
                                        >
                                            Initiate Project
                                        </Button>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        )}
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                        <Input 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={`Search ${activeTab}...`} 
                            className="pl-9 h-9 text-xs border-gray-200 bg-gray-50 focus-visible:ring-[#C8102E] rounded-md font-medium" 
                        />
                    </div>
                </header>

                <ScrollArea className="flex-1">
                    <div className="p-3 space-y-1">
                        {activeTab === 'chat' && mockUsers.filter(u => u.id !== currentUser.id).map(user => (
                            <button 
                                key={user.id}
                                onClick={() => setSelectedChatId(user.id)}
                                className={cn(
                                    "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all",
                                    selectedChatId === user.id ? "bg-white shadow-sm ring-1 ring-gray-100" : "hover:bg-gray-200/50"
                                )}
                            >
                                <div className="relative">
                                    <Avatar className="w-10 h-10 border border-gray-100">
                                        <div className="w-full h-full flex items-center justify-center text-white font-bold text-xs" style={{ backgroundColor: user.color }}>{user.initials}</div>
                                    </Avatar>
                                    {user.online && <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-[#F3F2F1] rounded-full" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-bold text-gray-900 truncate">{user.name}</h4>
                                    <p className="text-[10px] text-gray-500 font-medium truncate uppercase opacity-70">{user.role}</p>
                                </div>
                            </button>
                        ))}

                        {activeTab === 'teams' && teamsState.map(team => (
                            <button 
                                key={team.id}
                                onClick={() => setSelectedTeamId(team.id)}
                                className={cn(
                                    "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all",
                                    selectedTeamId === team.id ? "bg-white shadow-sm ring-1 ring-gray-100" : "hover:bg-gray-200/50"
                                )}
                            >
                                <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-black text-sm" style={{ backgroundColor: team.color }}>
                                    {team.name.charAt(0)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-bold text-gray-900 truncate">{team.name}</h4>
                                    <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">{team.members.length} Members</p>
                                </div>
                            </button>
                        ))}

                        {activeTab === 'projects' && projectsState.map(project => {
                            const completed = project.phases.filter(ph => ph.status === 'done').length;
                            const total = project.phases.length;
                            const percent = (completed / total) * 100;
                            return (
                                <button 
                                    key={project.id}
                                    onClick={() => setSelectedProjectId(project.id)}
                                    className={cn(
                                        "w-full p-4 rounded-xl text-left transition-all space-y-3",
                                        selectedProjectId === project.id ? "bg-white shadow-sm ring-1 ring-gray-100" : "hover:bg-gray-200/50"
                                    )}
                                >
                                    <h4 className="text-sm font-black text-gray-900 uppercase tracking-tighter">{project.title}</h4>
                                    <div className="space-y-1.5">
                                        <div className="w-full bg-gray-200 h-1 rounded-full overflow-hidden">
                                            <div className="bg-[#C8102E] h-full transition-all duration-500" style={{ width: `${percent}%` }} />
                                        </div>
                                        <div className="flex justify-between text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                                            <span>Progress</span>
                                            <span className="text-[#C8102E]">{completed}/{total} Phases</span>
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </ScrollArea>
            </aside>

            {/* 3. Main Content Area */}
            <main className="flex-1 flex flex-col min-w-0 bg-white">
                {/* Top Bar */}
                <header className="h-[60px] flex-shrink-0 flex items-center justify-between px-6 border-b border-[#EDEBE9] bg-white">
                    <div className="flex items-center gap-3">
                        <h2 className="text-base font-black text-gray-900 uppercase tracking-tighter">
                            {selectedChatId ? mockUsers.find(u => u.id === selectedChatId)?.name : 
                             selectedTeamId ? teamsState.find(t => t.id === selectedTeamId)?.name :
                             selectedProjectId ? projectsState.find(p => p.id === selectedProjectId)?.title :
                             "Select an item to view"}
                        </h2>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex flex-col items-end">
                            <span className="text-sm font-black text-gray-900 uppercase tracking-widest leading-none mb-1">
                                {currentUser.name}
                            </span>
                            <span className="text-[10px] font-black text-red-600 uppercase tracking-[0.2em] opacity-80">
                                {currentUser.role.replace('_', ' ')}
                            </span>
                        </div>
                        <Avatar className="w-10 h-10 border border-gray-200 shadow-sm">
                            <div className="w-full h-full flex items-center justify-center text-white font-bold text-xs" style={{ backgroundColor: currentUser.color }}>{currentUser.initials}</div>
                        </Avatar>
                    </div>
                </header>

                <div className="flex-1 relative overflow-hidden flex">
                    {/* Content Section based on selected item */}
                    {activeTab === 'chat' && selectedChatId && (
                        <div className="flex-1 flex flex-col bg-white">
                            <ScrollArea className="flex-1 p-6">
                                <div className="space-y-6 max-w-4xl mx-auto">
                                    {getVisibleMessages(selectedChatId).map(msg => {
                                        const isMine = msg.senderId === currentUser.id;
                                        const hrsLeft = Math.max(0, Math.floor((86400000 - (Date.now() - msg.createdAt)) / 3600000));
                                        const minsLeft = Math.max(0, Math.floor(((86400000 - (Date.now() - msg.createdAt)) % 3600000) / 60000));

                                        return (
                                            <div key={msg.id} className={cn("flex gap-3 max-w-[80%]", isMine ? "ml-auto flex-row-reverse" : "")}>
                                                <Avatar className="w-8 h-8 shrink-0">
                                                    <div className="w-full h-full flex items-center justify-center text-white font-bold text-[10px]" style={{ backgroundColor: isMine ? currentUser.color : mockUsers.find(u => u.id === msg.senderId)?.color }}>{isMine ? currentUser.initials : mockUsers.find(u => u.id === msg.senderId)?.initials}</div>
                                                </Avatar>
                                                <div className={cn("space-y-1.5", isMine ? "items-end text-right" : "")}>
                                                    <div className="flex items-center gap-2 mb-0.5">
                                                        <span className="text-[10px] font-black text-gray-900 uppercase tracking-tight">{isMine ? 'You' : mockUsers.find(u => u.id === msg.senderId)?.name}</span>
                                                        <span className="text-[10px] text-gray-400 font-bold">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                    </div>
                                                    <div className={cn(
                                                        "group relative px-4 py-3 rounded-2xl text-sm font-medium leading-relaxed shadow-sm overflow-hidden",
                                                        isMine ? "bg-[#C8102E] text-white rounded-tr-none" : "bg-[#F3F2F1] text-gray-900 rounded-tl-none"
                                                    )}>
                                                        {msg.type === 'image' && (
                                                            <img src={`http://localhost:5000${msg.attachment_url}`} className="max-w-full rounded-xl mb-2" alt="Attachment" />
                                                        )}
                                                        {msg.type === 'video' && (
                                                            <video src={`http://localhost:5000${msg.attachment_url}`} controls className="max-w-full rounded-xl mb-2" />
                                                        )}
                                                        {msg.content}
                                                        <button 
                                                            onClick={() => dispatchMessages({ type: 'TOGGLE_SAVE', messageId: msg.id })}
                                                            className={cn(
                                                                "absolute top-1/2 -translate-y-1/2 p-2 rounded-full transition-all opacity-0 group-hover:opacity-100",
                                                                isMine ? "right-full mr-2 hover:bg-gray-100 text-gray-400" : "left-full ml-2 hover:bg-gray-100 text-gray-400",
                                                                msg.saved && "message-saved opacity-100 text-yellow-500 scale-110"
                                                            )}
                                                        >
                                                            <Star className={cn("w-4 h-4", msg.saved && "fill-current")} />
                                                        </button>
                                                    </div>
                                                    {!msg.saved && (
                                                        <div className="flex items-center gap-1 text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-1">
                                                            <Clock className="w-3 h-3" /> Expires in {hrsLeft}h {minsLeft}m
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </ScrollArea>
                            
                            {/* Chat Input */}
                            <div className="p-6 border-t border-[#EDEBE9] bg-white">
                                <div className="max-w-4xl mx-auto bg-[#F3F2F1] rounded-2xl p-2 shadow-inner border border-gray-100">
                                    <Textarea 
                                        value={messageInput}
                                        onChange={(e) => setMessageInput(e.target.value)}
                                        placeholder="Type a message..." 
                                        className="border-none bg-transparent focus-visible:ring-0 min-h-[44px] h-[44px] resize-none font-medium text-sm" 
                                    />
                                    <div className="flex items-center justify-between px-2 py-1.5 border-t border-gray-200 mt-2">
                                        <div className="flex items-center gap-1.5">
                                            <Button size="icon" variant="ghost" className="w-9 h-9 text-gray-400 hover:text-[#C8102E] hover:bg-[#C8102E]/5 rounded-lg transition-all" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                                                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
                                            </Button>
                                            <Button size="icon" variant="ghost" className="w-9 h-9 text-gray-400 hover:text-[#C8102E] hover:bg-[#C8102E]/5 rounded-lg transition-all" onClick={() => fileInputRef.current?.click()} disabled={uploading}><Image className="w-4 h-4" /></Button>
                                            <Button size="icon" variant="ghost" className="w-9 h-9 text-gray-400 hover:text-[#C8102E] hover:bg-[#C8102E]/5 rounded-lg transition-all" onClick={() => fileInputRef.current?.click()} disabled={uploading}><Video className="w-4 h-4" /></Button>
                                        </div>
                                        <Button 
                                            className="bg-[#C8102E] hover:bg-[#A60D26] text-white rounded-xl h-9 px-5 font-black uppercase text-xs tracking-widest shadow-lg shadow-[#C8102E]/20 transition-all hover:scale-[1.02] active:scale-95"
                                            onClick={() => {
                                                if (!messageInput.trim()) return;
                                                const msg: Message = {
                                                    id: Date.now().toString(),
                                                    senderId: currentUser.id,
                                                    recipientId: selectedChatId || undefined,
                                                    content: messageInput,
                                                    createdAt: Date.now(),
                                                    saved: false,
                                                    type: 'text'
                                                };
                                                dispatchMessages({ type: 'ADD_MESSAGE', chatId: selectedChatId!, message: msg });
                                                socket?.emit('send_message', msg);
                                                setMessageInput("");
                                            }}
                                        >Send</Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Hidden Global File Input */}
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*,video/*"
                        onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file || !socket) return;
                            
                            setUploading(true);
                            const formData = new FormData();
                            formData.append('file', file);
                            
                            try {
                                const res = await axios.post("http://localhost:5000/api/upload", formData, {
                                    headers: { 
                                        'Content-Type': 'multipart/form-data',
                                        Authorization: `Bearer ${authProfile?.token || 'Bearer ' + localStorage.getItem('token')}` 
                                    }
                                });
                                
                                const fileUrl = res.data.url;
                                const fileType = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'file';
                                
                                const msg: Message = {
                                    id: Date.now().toString(),
                                    senderId: currentUser.id,
                                    recipientId: activeTab === 'chat' ? selectedChatId || undefined : undefined,
                                    teamId: activeTab === 'teams' ? selectedTeamId || undefined : undefined,
                                    content: `Sent a ${fileType}`,
                                    type: fileType as any,
                                    attachment_url: fileUrl,
                                    createdAt: Date.now(),
                                    saved: false
                                };
                                
                                const targetId = activeTab === 'chat' ? selectedChatId : selectedTeamId;
                                if (targetId) {
                                    dispatchMessages({ type: 'ADD_MESSAGE', chatId: targetId, message: msg });
                                    socket.emit('send_message', msg);
                                }
                            } catch (err) {
                                console.error("Upload failed", err);
                            } finally {
                                setUploading(false);
                            }
                        }}
                    />

                    {activeTab === 'teams' && selectedTeamId && activeTeam && (
                        <div className="flex-1 flex overflow-hidden">
                            {/* Team Chat Main */}
                            <div className="flex-1 flex flex-col bg-white border-r border-[#EDEBE9]">
                                <ScrollArea className="flex-1 p-6">
                                    <div className="space-y-6 max-w-4xl mx-auto">
                                        {(messagesState[selectedTeamId] || []).map(msg => {
                                            const isMine = msg.senderId === currentUser.id;
                                            return (
                                                <div key={msg.id} className={cn("flex gap-3 max-w-[80%]", isMine ? "ml-auto flex-row-reverse" : "")}>
                                                    <Avatar className="w-8 h-8 shrink-0">
                                                        <div className="w-full h-full flex items-center justify-center text-white font-bold text-[10px]" style={{ backgroundColor: isMine ? currentUser.color : mockUsers.find(u => u.id === msg.senderId)?.color }}>{isMine ? currentUser.initials : mockUsers.find(u => u.id === msg.senderId)?.initials}</div>
                                                    </Avatar>
                                                    <div className={cn("space-y-1.5", isMine ? "items-end text-right" : "")}>
                                                        <div className="flex items-center gap-2 mb-0.5">
                                                            <span className="text-[10px] font-black text-gray-900 uppercase tracking-tight">{isMine ? 'You' : mockUsers.find(u => u.id === msg.senderId)?.name}</span>
                                                        </div>
                                                        <div className={cn(
                                                            "px-4 py-3 rounded-2xl text-sm font-medium shadow-sm overflow-hidden",
                                                            isMine ? "bg-[#C8102E] text-white rounded-tr-none" : "bg-[#F3F2F1] text-gray-900 rounded-tl-none"
                                                        )}>
                                                            {msg.type === 'image' && (
                                                                <img src={`http://localhost:5000${msg.attachment_url}`} className="max-w-full rounded-xl mb-2" alt="Attachment" />
                                                            )}
                                                            {msg.type === 'video' && (
                                                                <video src={`http://localhost:5000${msg.attachment_url}`} controls className="max-w-full rounded-xl mb-2" />
                                                            )}
                                                            {msg.content}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </ScrollArea>
                                <div className="p-6 border-t border-[#EDEBE9] bg-white">
                                    <div className="max-w-4xl mx-auto bg-[#F3F2F1] rounded-2xl p-2 shadow-inner border border-gray-100">
                                        <Textarea 
                                            value={messageInput}
                                            onChange={(e) => setMessageInput(e.target.value)}
                                            placeholder={`Message ${activeTeam.name}...`} 
                                            className="border-none bg-transparent focus-visible:ring-0 min-h-[44px] h-[44px] resize-none font-medium text-sm" 
                                        />
                                        <div className="flex items-center justify-between px-2 py-1.5 border-t border-gray-200 mt-2">
                                            <div className="flex items-center gap-1.5">
                                                <Button size="icon" variant="ghost" className="w-9 h-9 text-gray-400 hover:text-[#C8102E] rounded-lg" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                                                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
                                                </Button>
                                                <Button size="icon" variant="ghost" className="w-9 h-9 text-gray-400 hover:text-[#C8102E] rounded-lg" onClick={() => fileInputRef.current?.click()} disabled={uploading}><Image className="w-4 h-4" /></Button>
                                                <Button size="icon" variant="ghost" className="w-9 h-9 text-gray-400 hover:text-[#C8102E] rounded-lg" onClick={() => fileInputRef.current?.click()} disabled={uploading}><Video className="w-4 h-4" /></Button>
                                            </div>
                                            <Button 
                                                className="bg-[#C8102E] hover:bg-[#A60D26] text-white rounded-xl h-9 px-5 font-black uppercase text-xs tracking-widest shadow-lg shadow-[#C8102E]/20" 
                                                onClick={() => {
                                                    if (!messageInput.trim()) return;
                                                    const msg: Message = {
                                                        id: Date.now().toString(),
                                                        senderId: currentUser.id,
                                                        content: messageInput,
                                                        createdAt: Date.now(),
                                                        teamId: selectedTeamId || undefined,
                                                        saved: false,
                                                        type: 'text'
                                                    };
                                                    dispatchMessages({ type: 'ADD_MESSAGE', chatId: selectedTeamId!, message: msg });
                                                    socket?.emit('send_message', msg);
                                                    setMessageInput("");
                                                }}
                                            >Send</Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            {/* Member Sidebar (200px) */}
                            <aside className="w-[240px] flex-shrink-0 bg-white p-6 hidden lg:block">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-6">Team Members</h4>
                                <div className="space-y-4">
                                    {mockUsers.filter(u => isMember(activeTeam, u.id)).map(member => (
                                        <div key={member.id} className="flex items-center gap-3">
                                            <div className="relative">
                                                <Avatar className="w-8 h-8">
                                                    <div className="w-full h-full flex items-center justify-center text-white font-bold text-[10px]" style={{ backgroundColor: member.color }}>{member.initials}</div>
                                                </Avatar>
                                                <div className={cn("absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white", member.online ? "bg-green-500" : "bg-gray-300")} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-black text-gray-900 truncate uppercase mt-0.5">{member.name.split(' ')[0]}</p>
                                                <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest leading-none">{member.role}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </aside>
                        </div>
                    )}

                    {activeTab === 'projects' && selectedProjectId && activeProject && (
                        <ScrollArea className="flex-1 bg-[#F8F9FA]">
                            <div className="p-8 max-w-5xl mx-auto space-y-12">
                                {/* Project Card */}
                                <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100 flex items-start gap-8 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#C8102E]/5 rounded-bl-[100px]" />
                                    <div className="w-24 h-24 rounded-3xl bg-[#C8102E] flex items-center justify-center text-white text-4xl font-black shadow-2xl">
                                        {activeProject.title.charAt(0)}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-4 mb-3">
                                            <h2 className="text-3xl font-black text-gray-900 uppercase tracking-tighter">{activeProject.title}</h2>
                                            <Badge className="bg-gray-100 text-gray-600 border-none font-bold uppercase text-[10px] py-1 px-3">
                                                {teamsState.find(t => t.id === activeProject.teamId)?.name} Team
                                            </Badge>
                                        </div>
                                        <p className="text-gray-500 font-medium leading-relaxed max-w-2xl text-sm mb-6">{activeProject.description}</p>
                                        <div className="flex items-center gap-12">
                                            <div>
                                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">Timeline</span>
                                                <p className="text-sm font-black text-gray-900">{activeProject.startDate} — {activeProject.endDate}</p>
                                            </div>
                                            <div>
                                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1">Overall Progress</span>
                                                <div className="flex items-center gap-4">
                                                    <div className="text-3xl font-black text-[#C8102E]">
                                                        {Math.round((activeProject.phases.filter(ph => ph.status === 'done').length / activeProject.phases.length) * 100)}%
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Roadmap Visualization */}
                                <div className="space-y-6">
                                    <h3 className="text-lg font-black text-gray-900 uppercase tracking-tighter flex items-center gap-3">
                                        <span className="w-8 h-1 bg-[#C8102E]" /> Project Roadmap
                                    </h3>
                                    
                                    <div className="relative pl-12 pt-4">
                                        {/* Vertical Progress Line */}
                                        <div className="absolute left-[23px] top-0 bottom-0 w-1 bg-gray-100 rounded-full">
                                            <div 
                                                className="bg-[#C8102E] w-full rounded-full transition-all duration-1000 ease-out" 
                                                style={{ height: `${(activeProject.phases.filter(ph => ph.status === 'done').length / activeProject.phases.length) * 100}%` }}
                                            />
                                        </div>

                                        <div className="space-y-12">
                                            {activeProject.phases.map((phase, i) => (
                                                <div key={phase.id} className="relative">
                                                    {/* Node Point */}
                                                    <div className={cn(
                                                        "absolute -left-[35px] top-4 w-9 h-9 rounded-full border-4 border-white shadow-lg flex items-center justify-center transition-all duration-500 z-10",
                                                        phase.status === 'done' ? "bg-[#C8102E]" : phase.status === 'active' ? "bg-white ring-4 ring-[#C8102E]/20" : "bg-gray-100"
                                                    )}>
                                                        {phase.status === 'done' ? <Check className="w-4 h-4 text-white stroke-[4]" /> : 
                                                         phase.status === 'active' ? <div className="w-2.5 h-2.5 rounded-full bg-[#C8102E] animate-pulse" /> : null}
                                                    </div>

                                                    <div className={cn(
                                                        "bg-white rounded-2xl p-6 border transition-all duration-300",
                                                        phase.status === 'active' ? "border-[#C8102E]/40 shadow-xl shadow-[#C8102E]/5 ring-1 ring-[#C8102E]/10" : "border-gray-100 shadow-sm"
                                                    )}>
                                                        <div className="flex items-start justify-between mb-4">
                                                            <div>
                                                                <span className="text-[9px] font-black text-[#C8102E] uppercase tracking-[0.2em] mb-1 block">Phase {i + 1}</span>
                                                                <h4 className="text-xl font-black text-gray-900 tracking-tighter uppercase">{phase.name}</h4>
                                                            </div>
                                                            <div className="text-right">
                                                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">Period</span>
                                                                <p className="text-xs font-black text-gray-700">{phase.start} — {phase.end}</p>
                                                            </div>
                                                        </div>
                                                        <p className="text-sm text-gray-500 font-medium mb-6 leading-relaxed ">{phase.desc}</p>
                                                        
                                                        <div className="flex items-center justify-between border-t border-gray-50 pt-5">
                                                            <div className="flex items-center gap-3">
                                                                <Avatar className="w-8 h-8 border border-gray-100">
                                                                    <div className="w-full h-full flex items-center justify-center text-white font-bold text-[10px]" style={{ backgroundColor: mockUsers.find(u => u.id === phase.assigneeId)?.color }}>{mockUsers.find(u => u.id === phase.assigneeId)?.initials}</div>
                                                                </Avatar>
                                                                <div>
                                                                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Assignee</p>
                                                                    <p className="text-xs font-black text-gray-900">{mockUsers.find(u => u.id === phase.assigneeId)?.name}</p>
                                                                </div>
                                                            </div>
                                                            
                                                            {canCreate(currentUser) && (
                                                                <Button 
                                                                    variant={phase.status === 'done' ? "ghost" : "default"}
                                                                    onClick={() => {
                                                                        dispatchProjects({ type: 'TOGGLE_PHASE', projectId: activeProject.id, phaseId: phase.id });
                                                                        socket?.emit('update_project_phase', { projectId: activeProject.id, phaseId: phase.id, status: phase.status === 'done' ? 'pending' : 'done' });
                                                                    }}
                                                                    className={cn(
                                                                        "h-10 px-6 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all",
                                                                        phase.status === 'done' ? "text-gray-400 hover:text-[#C8102E]" : "bg-[#C8102E] hover:bg-[#A60D26] text-white shadow-lg shadow-[#C8102E]/20"
                                                                    )}
                                                                >
                                                                    {phase.status === 'done' ? "Mark Pending" : "Mark Complete"}
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </ScrollArea>
                    )}

                    {!selectedChatId && !selectedTeamId && !selectedProjectId && (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-gray-50">
                            <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center mb-6 shadow-xl border border-gray-100">
                                {activeTab === 'chat' && <MessageSquare className="w-10 h-10 text-gray-200" />}
                                {activeTab === 'teams' && <Users className="w-10 h-10 text-gray-200" />}
                                {activeTab === 'projects' && <FolderKanban className="w-10 h-10 text-gray-200" />}
                            </div>
                            <h3 className="text-2xl font-black text-gray-900 uppercase tracking-tighter mb-2">Welcome to {activeTab}</h3>
                            <p className="text-sm text-gray-400 font-bold uppercase tracking-widest max-w-[280px]">Select a conversation or team from the left panel to get started.</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default TeamsLayout;
