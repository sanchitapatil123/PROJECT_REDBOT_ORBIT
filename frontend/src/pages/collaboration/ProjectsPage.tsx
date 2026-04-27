import React, { useState, useReducer, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
    FolderKanban, Plus, Check, Clock, CalendarDays, 
    ChevronRight, AlertCircle, TrendingUp, Search
} from 'lucide-react';
import { 
    Project, Phase, User, mockUsers, initialProjects, 
    initialTeams, projectsReducer 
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
import { API_BASE, SOCKET_URL } from '@/config';

const SubPhasesList = ({ phaseId, canCreate }: { phaseId: string, canCreate: boolean }) => {
    const [subs, setSubs] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchSubs = async () => {
        try {
            const res = await fetch(`${API_BASE}/projects/phases/${phaseId}/sub-phases`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (Array.isArray(data)) setSubs(data);
        } catch (err) {}
    };

    useEffect(() => { fetchSubs(); }, [phaseId]);

    return (
        <div className="mb-8 space-y-3 pl-4 border-l-2 border-gray-100">
            <h5 className="text-[9px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <AlertCircle className="w-3 h-3" /> 
                Sub-Phase Execution
            </h5>
            <div className="flex flex-wrap gap-2">
                {subs.map(s => (
                    <Badge 
                        key={s.id} 
                        variant={s.status === 'done' ? "default" : "secondary"} 
                        className={cn(
                            "text-[8px] px-2 py-0.5 cursor-pointer transition-all",
                            s.status === 'done' ? "bg-green-500 hover:bg-green-600" : "opacity-70 hover:opacity-100"
                        )}
                        onClick={async () => {
                            if (!canCreate) return;
                            try {
                                await fetch(`${API_BASE}/projects/sub-phases/${s.id}`, {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                    body: JSON.stringify({ status: s.status === 'done' ? 'pending' : 'done' })
                                });
                                soundEngine.playBeep();
                                fetchSubs();
                            } catch (err) {}
                        }}
                    >
                        {s.status === 'done' && <Check className="w-2 h-2 mr-1" />}
                        {s.title}
                    </Badge>
                ))}
                {canCreate && (
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 text-[8px] font-black text-primary p-1">+ ADD SUB-PHASE</Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-sm bg-white rounded-2xl">
                            <DialogHeader><DialogTitle className="text-sm font-black uppercase">Attach Sub-task</DialogTitle></DialogHeader>
                            <div className="space-y-4 py-4">
                                <Input id={`sub-title-${phaseId}`} placeholder="Sub-phase Title" className="text-xs h-9 rounded-xl" />
                                <Button 
                                    className="w-full h-9 text-xs font-black uppercase bg-[#C8102E] text-white rounded-xl"
                                    onClick={async () => {
                                        const title = (document.getElementById(`sub-title-${phaseId}`) as HTMLInputElement).value;
                                        if (!title) return;
                                        try {
                                            await fetch(`${API_BASE}/projects/phases/${phaseId}/sub-phases`, {
                                                method: 'POST',
                                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                                body: JSON.stringify({ title })
                                            });
                                            soundEngine.playSuccess();
                                            toast.success("Sub-phase attached");
                                            fetchSubs();
                                            (document.getElementById(`sub-title-${phaseId}`) as HTMLInputElement).value = '';
                                        } catch (err) {}
                                    }}
                                >
                                    Confirm Alignment
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                )}
            </div>
        </div>
    );
};

const ProjectsPage = () => {
    const { user: authUser, role: authRole, profile: authProfile } = useAuth();
    const [projectsState, dispatchProjects] = useReducer(projectsReducer, initialProjects);
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
    const [socket, setSocket] = useState<Socket | null>(null);
    const [allUsers, setAllUsers] = useState<User[]>([]);

    const [newProjMembers, setNewProjMembers] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

    const fetchProjects = async () => {
        try {
            const res = await fetch(`${API_BASE}/projects`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (Array.isArray(data)) {
                // Map backend projects to frontend state
                const formatted = data.map(p => ({
                    ...p,
                    startDate: p.start_date || '2026',
                    endDate: p.end_date || '2027',
                    phases: Array.isArray(p.phases) ? p.phases : [],
                    memberIds: p.memberIds || []
                }));
                // We'll update the reducer or state here
                // For now, let's assume we can dispatch a SET_PROJECTS action 
                // Or just use a separate state if the reducer is too complex to update now
                // Actually, let's keep using the reducer but add a SET action if needed
                // For simplicity in this session, I'll just update the local state variable if I can
                // But the reducer is better for consistency.
                dispatchProjects({ type: 'SET_PROJECTS', projects: formatted });
            }
        } catch (err) { console.error('Failed to fetch projects', err); }
    };

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const res = await fetch(`${API_BASE}/settings/profiles`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (Array.isArray(data)) {
                    const formatted = data.map(u => ({
                        id: u.user_id,
                        name: u.full_name,
                        initials: u.full_name.split(' ').map(n => n[0]).join('').toUpperCase(),
                        role: u.role,
                        color: roleColors[u.role] || '#666',
                        online: false
                    }));
                    setAllUsers(formatted);
                }
            } catch (err) { console.error('Failed to fetch profiles', err); }
        };
        fetchUsers();
        fetchProjects();
    }, []);

    const roleColors: any = { admin: '#C8102E', team_leader: '#1B1F3B', senior: '#2D3748', junior: '#4A5568', intern: '#718096' };

    // Create Project Form
    const [newProjTitle, setNewProjTitle] = useState('');
    const [newProjDesc, setNewProjDesc] = useState('');
    const [newProjTeam, setNewProjTeam] = useState('');
    const [newProjPhases, setNewProjPhases] = useState<Partial<Phase>[]>([{ name: '', desc: '', assigneeIds: [], start: '', end: '', status: 'pending' }]);

    useEffect(() => {
        const newSocket = io(SOCKET_URL);
        setSocket(newSocket);
        if (authUser?.id) newSocket.emit('register', authUser.id);
        
        newSocket.on('project_phase_updated', (data) => {
            dispatchProjects({ type: 'TOGGLE_PHASE', projectId: data.projectId, phaseId: data.phaseId });
        });

        return () => { newSocket.close(); };
    }, [authUser]);

    const activeProject = useMemo(() => projectsState.find(p => p.id === selectedProjectId), [projectsState, selectedProjectId]);
    const canCreate = authRole === 'admin' || authRole === 'team_leader';

    const handleTogglePhase = (projectId: string, phaseId: string) => {
        dispatchProjects({ type: 'TOGGLE_PHASE', projectId, phaseId });
        socket?.emit('update_project_phase', { projectId, phaseId, status: 'toggled' });
    };

    return (
        <div className="flex h-[calc(100vh-6rem)] w-full bg-white overflow-hidden transition-all duration-300">
            <aside className="w-80 flex-shrink-0 bg-gray-50/50 dark:bg-white/5 border-r border-gray-100 dark:border-white/10 flex flex-col">
                <div className="p-6 border-b border-gray-100 dark:border-white/5 bg-white ">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-black text-foreground uppercase tracking-tighter">Roadmaps</h2>
                        {canCreate && (
                            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button size="icon" className="bg-[#C8102E] hover:bg-[#A60D26] text-white rounded-xl shadow-lg shadow-red-500/20"><Plus className="w-5 h-5" /></Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-2xl bg-white  border border-border/50 shadow-2xl rounded-3xl max-h-[90vh] overflow-y-auto">
                                    <DialogHeader>
                                        <DialogTitle className="text-xl font-black text-foreground uppercase tracking-tighter">Strategic Roadmap Initiation</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-6 py-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Project Name</label>
                                                <Input value={newProjTitle} onChange={e => setNewProjTitle(e.target.value)} className="h-11 border-gray-100 rounded-xl font-bold" />
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Responsible Unit</label>
                                                <select className="w-full h-11 px-3 border border-gray-100 rounded-xl font-bold text-sm bg-white" value={newProjTeam} onChange={e => setNewProjTeam(e.target.value)}>
                                                    <option value="">Select unit</option>
                                                    {initialTeams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Team Deployment</label>
                                            <div className="grid grid-cols-2 gap-2 p-4 bg-gray-50 border border-gray-100 rounded-2xl max-h-48 overflow-y-auto">
                                                {allUsers.map(u => (
                                                    <label key={u.id} className="flex items-center gap-3 p-2 hover:bg-white rounded-xl cursor-pointer transition-all border border-transparent hover:border-gray-100">
                                                        <input 
                                                            type="checkbox" 
                                                            className="w-4 h-4 rounded border-gray-300 text-[#C8102E] focus:ring-[#C8102E]"
                                                            checked={newProjMembers.includes(u.id)}
                                                            onChange={(e) => {
                                                                if (e.target.checked) setNewProjMembers([...newProjMembers, u.id]);
                                                                else setNewProjMembers(newProjMembers.filter(id => id !== u.id));
                                                            }}
                                                        />
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-6 h-6 rounded-full flex items-center justify-center text-[8px] font-black text-white" style={{ backgroundColor: u.color }}>{u.initials}</div>
                                                            <span className="text-[11px] font-bold text-foreground">{u.name}</span>
                                                        </div>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Phase Breakdown</label>
                                            {newProjPhases.map((phase, i) => (
                                                <div key={i} className="p-4 bg-gray-50 border border-gray-100 rounded-2xl relative space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <Input 
                                                            placeholder={`Phase ${i + 1} Name`} 
                                                            className="h-10 font-black uppercase text-foreground border-none p-0 bg-transparent focus-visible:ring-0 w-2/3" 
                                                            value={phase.name}
                                                            onChange={e => {
                                                                const updated = [...newProjPhases];
                                                                updated[i].name = e.target.value;
                                                                setNewProjPhases(updated);
                                                            }}
                                                        />
                                                        {phase.name && (
                                                            <div className="flex items-center gap-2 px-3 py-1 bg-green-500/10 rounded-full border border-green-500/20">
                                                                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                                                                <span className="text-[9px] font-black text-green-600 uppercase tracking-widest">Constructing</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                        <div className="col-span-3 space-y-2">
                                                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block">Phase Contributors</label>
                                                            <div className="grid grid-cols-2 gap-2 p-2 bg-white border border-gray-200 rounded-xl max-h-32 overflow-y-auto">
                                                                {allUsers.map(u => (
                                                                    <label key={u.id} className="flex items-center gap-2 p-1.5 hover:bg-gray-50 rounded-lg cursor-pointer transition-all border border-transparent">
                                                                        <input 
                                                                            type="checkbox" 
                                                                            className="w-3.5 h-3.5 rounded border-gray-400 text-[#C8102E] focus:ring-[#C8102E]"
                                                                            checked={phase.assigneeIds?.includes(u.id)}
                                                                            onChange={(e) => {
                                                                                const updated = [...newProjPhases];
                                                                                const currentIds = updated[i].assigneeIds || [];
                                                                                if (e.target.checked) updated[i].assigneeIds = [...currentIds, u.id];
                                                                                else updated[i].assigneeIds = currentIds.filter(id => id !== u.id);
                                                                                setNewProjPhases(updated);
                                                                            }}
                                                                        />
                                                                        <span className="text-[10px] font-bold text-foreground">{u.name}</span>
                                                                    </label>
                                                                ))}
                                                            </div>
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div className="space-y-1">
                                                                <label className="text-[8px] font-black text-gray-400 uppercase tracking-widest ml-1">START WINDOW</label>
                                                                <Input className="text-[10px] h-8 bg-white border border-gray-100 rounded-lg font-bold" placeholder="e.g. JAN W1" value={phase.start} onChange={e => {
                                                                    const updated = [...newProjPhases];
                                                                    updated[i].start = e.target.value;
                                                                    setNewProjPhases(updated);
                                                                }} />
                                                            </div>
                                                            <div className="space-y-1">
                                                                <label className="text-[8px] font-black text-gray-400 uppercase tracking-widest ml-1">END WINDOW</label>
                                                                <Input className="text-[10px] h-8 bg-white border border-gray-100 rounded-lg font-bold" placeholder="e.g. FEB W2" value={phase.end} onChange={e => {
                                                                    const updated = [...newProjPhases];
                                                                    updated[i].end = e.target.value;
                                                                    setNewProjPhases(updated);
                                                                }} />
                                                            </div>
                                                        </div>
                                                </div>
                                            ))}
                                            <Button variant="ghost" size="sm" className="text-red-600 font-black uppercase tracking-widest text-[9px]" onClick={() => setNewProjPhases([...newProjPhases, { name: '', desc: '', assigneeIds: [], start: '', end: '', status: 'pending' }])}>+ ADD MILESTONE</Button>
                                        </div>
                                        <Button className="w-full h-12 bg-[#C8102E] text-white font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-red-500/20" 
                                            disabled={isLoading}
                                            onClick={async () => {
                                                setIsLoading(true);
                                                try {
                                                    const res = await fetch(`${API_BASE}/projects`, {
                                                        method: 'POST',
                                                        headers: { 
                                                            'Content-Type': 'application/json',
                                                            'Authorization': `Bearer ${token}`
                                                        },
                                                        body: JSON.stringify({
                                                            title: newProjTitle,
                                                            description: newProjDesc,
                                                            teamId: newProjTeam,
                                                            memberIds: newProjMembers,
                                                            phases: newProjPhases.map((ph, idx) => ({ ...ph, id: `ph${idx}`, status: 'pending' })),
                                                            startDate: '2026',
                                                            endDate: '2027'
                                                        })
                                                    });
                                                    
                                                    if (res.ok) {
                                                        const data = await res.json();
                                                        soundEngine.playSuccess();
                                                        toast.success("Strategic Roadmap Activated");
                                                        fetchProjects();
                                                        setNewProjTitle(''); setNewProjDesc(''); setNewProjTeam(''); setNewProjMembers([]); setNewProjPhases([{ name: '', desc: '', assigneeIds: [], start: '', end: '', status: 'pending' }]);
                                                        setIsCreateDialogOpen(false);
                                                    }
                                                } catch (err) {
                                                    console.error('Failed to create project', err);
                                                    toast.error("Deployment Failed: Check console for details");
                                                } finally {
                                                    setIsLoading(false);
                                                }
                                            }}>Confirm Roadmap</Button>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        )}
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input placeholder="Search project portfolio..." className="pl-10 bg-gray-50 dark:bg-white/5 border-none h-11 rounded-xl font-medium text-foreground" />
                    </div>
                </div>
                <ScrollArea className="flex-1">
                    <div className="p-3 space-y-1">
                        {projectsState.map(project => {
                            const completed = (project.phases || []).filter(ph => ph.status === 'done').length;
                            const total = (project.phases || []).length || 1;
                            const percent = Math.min(100, Math.round((completed / total) * 100));
                            return (
                                <button 
                                    key={project.id}
                                    onClick={() => setSelectedProjectId(project.id)}
                                    className={cn(
                                        "w-full p-5 rounded-2xl text-left transition-all group",
                                        selectedProjectId === project.id ? "bg-white dark:bg-white/10 shadow-xl ring-1 ring-gray-100 dark:ring-white/5" : "hover:bg-white/50 dark:hover:bg-white/5"
                                    )}
                                >
                                    <h4 className="text-sm font-black text-foreground uppercase tracking-tighter mb-4">{project.title}</h4>
                                    <div className="space-y-2">
                                        <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                                            <div className="bg-[#C8102E] h-full transition-all duration-700" style={{ width: `${percent}%` }} />
                                        </div>
                                        <div className="flex justify-between text-[9px] font-black text-gray-400 uppercase tracking-widest">
                                            <span>Milestones</span>
                                            <span className="text-[#C8102E]">{completed}/{total} Complete</span>
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </ScrollArea>
            </aside>

            {/* Middle: Interactive Vertical Roadmap Area */}
            <main className="flex-1 bg-white dark:bg-[#080808]">
                {selectedProjectId && activeProject ? (
                    <ScrollArea className="h-full bg-white dark:bg-[#080808]">
                        <div className="p-12 max-w-5xl mx-auto space-y-16">
                            {/* Roadmap Header */}
                            <div className="bg-gray-50 dark:bg-white/5 rounded-[40px] p-10 border border-gray-100 dark:border-white/10 flex items-start gap-10 relative overflow-hidden shadow-inner">
                                <div className="absolute top-0 right-0 w-48 h-48 bg-[#C8102E]/5 rounded-bl-[200px]" />
                                <div className="w-28 h-28 rounded-[35px] bg-[#C8102E] flex items-center justify-center text-white text-5xl font-black shadow-2xl">
                                    {activeProject.title.charAt(0)}
                                </div>
                                <div className="flex-1 relative z-10">
                                    <h2 className="text-4xl font-black text-foreground uppercase tracking-tighter mb-4">{activeProject.title}</h2>
                                    <div className="flex items-center gap-6">
                                        <div>
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] block mb-1">Unit Assignment</span>
                                            <Badge className="bg-background text-muted-foreground border border-border font-black uppercase text-[9px] py-1 px-3 shadow-sm">
                                                {initialTeams.find(t => t.id === activeProject.teamId)?.name} Team
                                            </Badge>
                                        </div>
                                        <div>
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] block mb-1">Team Deployment</span>
                                            <div className="flex flex-wrap gap-y-2 -space-x-2 mt-2">
                                                {activeProject.memberIds?.map(mId => {
                                                    const u = allUsers.find(user => user.id === mId);
                                                    if (!u) return null;
                                                    return (
                                                        <div key={mId} className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-[8px] font-black text-white shadow-md ring-1 ring-gray-100 shrink-0" style={{ backgroundColor: u.color }} title={u.name}>
                                                            {u.initials}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                        <div className="flex-1 text-right">
                                           {canCreate && (
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <Button variant="outline" className="text-[10px] font-black uppercase border-gray-200">Edit Roadmap</Button>
                                                    </DialogTrigger>
                                                     <DialogContent className="max-w-md bg-white  rounded-3xl border border-border/50">
                                                         <DialogHeader><DialogTitle className="uppercase font-black text-foreground">Refine Strategy</DialogTitle></DialogHeader>
                                                         <div className="space-y-4 py-4">
                                                             <div>
                                                                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1">PROJECT IDENTITY</label>
                                                                <Input defaultValue={activeProject.title} id="edit-proj-title" placeholder="Project Name" className="font-bold rounded-xl h-11 bg-background" />
                                                             </div>
                                                             <div>
                                                                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1">MISSION PARAMETERS</label>
                                                                <Textarea defaultValue={activeProject.description} id="edit-proj-desc" placeholder="Mission Description" className="font-medium rounded-xl bg-background min-h-[100px]" />
                                                             </div>
                                                             <Button className="w-full h-12 bg-[#C8102E] text-white font-black uppercase rounded-2xl shadow-lg shadow-red-500/20" onClick={async () => {
                                                                const title = (document.getElementById('edit-proj-title') as HTMLInputElement).value;
                                                                const desc = (document.getElementById('edit-proj-desc') as HTMLTextAreaElement).value;
                                                                try {
                                                                    const t = localStorage.getItem('redbot_token');
                                                                    await fetch(`${API_BASE}/projects/${activeProject.id}`, {
                                                                        method: 'PUT',
                                                                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                                                        body: JSON.stringify({ title, description: desc })
                                                                    });
                                                                    toast.success("Roadmap Updated");
                                                                    fetchProjects();
                                                                } catch (err) {}
                                                            }}>Update Strategic Parameters</Button>
                                                        </div>
                                                    </DialogContent>
                                                </Dialog>
                                           )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* High-Fidelity Vertical Timeline */}
                            <div className="relative pl-16 pt-8">
                                <div className="absolute left-[31px] top-0 bottom-0 w-1.5 bg-gray-50 rounded-full">
                                    <div 
                                        className="bg-[#C8102E] w-full rounded-full transition-all duration-1000 ease-out shadow-lg shadow-red-500/20" 
                                        style={{ height: `${(activeProject.phases.filter(ph => ph.status === 'done').length / activeProject.phases.length) * 100}%` }}
                                    />
                                </div>

                                <div className="space-y-16">
                                    {activeProject.phases.map((phase, i) => (
                                        <div key={phase.id} className="relative">
                                            <div className={cn(
                                                "absolute -left-[45px] top-4 w-11 h-11 rounded-[14px] border-4 border-white shadow-xl flex items-center justify-center transition-all duration-500 z-10",
                                                phase.status === 'done' ? "bg-[#C8102E]" : phase.status === 'active' ? "bg-white ring-8 ring-red-500/10" : "bg-gray-100"
                                            )}>
                                                {phase.status === 'done' ? <Check className="w-5 h-5 text-white stroke-[4]" /> : 
                                                 phase.status === 'active' ? <TrendingUp className="w-5 h-5 text-[#C8102E] animate-pulse" /> : null}
                                            </div>

                                            <div className={cn(
                                                "bg-white  rounded-[32px] p-8 border border-border dark:border-white/10 transition-all duration-500",
                                                phase.status === 'active' ? "border-[#C8102E]/30 shadow-2xl shadow-red-500/10 scale-[1.02]" : "shadow-sm"
                                            )}>
                                                <div className="flex items-start justify-between mb-6">
                                                    <div>
                                                        <span className="text-[10px] font-black text-[#C8102E] uppercase tracking-[0.3em] mb-2 block">Strategic Milestone {i + 1}</span>
                                                        <h4 className="text-2xl font-black text-foreground tracking-tighter uppercase">{phase.name}</h4>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">Operational Windows</span>
                                                        <p className="text-xs font-black text-foreground/80">{phase.start} — {phase.end}</p>
                                                    </div>
                                                </div>
                                                <p className="text-sm text-gray-500 font-medium mb-8 leading-relaxed ">{phase.desc}</p>
                                                
                                                {/* Sub-phases Section */}
                                                <SubPhasesList phaseId={phase.id} canCreate={canCreate} />

                                                <div className="flex items-center justify-between border-t border-gray-50 pt-6">
                                                    <div className="flex items-center gap-4 flex-1">
                                                        <div className="flex flex-wrap gap-y-2 -space-x-3">
                                                            {(phase.assigneeIds || []).map(uId => {
                                                                const u = allUsers.find(user => user.id === uId);
                                                                if (!u) return null;
                                                                return (
                                                                    <Avatar key={uId} className="w-10 h-10 border-2 border-white shadow-lg ring-1 ring-gray-100 shrink-0">
                                                                        <div className="w-full h-full flex items-center justify-center text-white font-bold text-[10px]" style={{ backgroundColor: u.color }}>{u.initials}</div>
                                                                    </Avatar>
                                                                );
                                                            })}
                                                            {(phase.assigneeIds || []).length === 0 && (
                                                                <Avatar className="w-10 h-10 border-2 border-dashed border-gray-300 bg-gray-50 flex items-center justify-center shrink-0">
                                                                    <span className="text-[10px] font-black text-gray-400">?</span>
                                                                </Avatar>
                                                            )}
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Milestone Unit</p>
                                                            <p className="text-sm font-black text-foreground">{(phase.assigneeIds || []).length} Contributors</p>
                                                        </div>
                                                    </div>
                                                    
                                                    {canCreate && (
                                                        <Button 
                                                            variant={phase.status === 'done' ? "ghost" : "default"}
                                                            onClick={async () => {
                                                                try {
                                                                    const t = localStorage.getItem('redbot_token');
                                                                    await fetch(`${API_BASE}/projects/phases/${phase.id}`, {
                                                                        method: 'PATCH',
                                                                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                                                        body: JSON.stringify({ status: phase.status === 'done' ? 'pending' : 'done' })
                                                                    });
                                                                    soundEngine.playSuccess();
                                                                    fetchProjects();
                                                                } catch (err) {}
                                                            }}
                                                            className={cn(
                                                                "h-11 px-8 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all",
                                                                phase.status === 'done' ? "text-gray-400 hover:text-red-600" : "bg-[#C8102E] hover:bg-[#A60D26] text-white shadow-xl shadow-red-500/20"
                                                            )}
                                                        >
                                                            {phase.status === 'done' ? "Reset Milestone" : "Complete Milestone"}
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </ScrollArea>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-white dark:bg-[#080808] h-full transition-all duration-500">
                        <div className="w-32 h-32 rounded-[40px] bg-gray-50 dark:bg-white/5 flex items-center justify-center mb-8 border-4 border-white dark:border-[#0d0d0d] shadow-2xl">
                            <FolderKanban className="w-14 h-14 text-gray-200 dark:text-white/10" />
                        </div>
                        <h3 className="text-3xl font-black text-foreground uppercase tracking-tighter mb-4">Strategic Mapping</h3>
                        <p className="text-sm text-gray-400 font-bold uppercase tracking-widest max-w-[320px]">Select a roadmap from the tactical portfolio to visualize phase progression and unit health.</p>
                    </div>
                )}
            </main>
        </div>
    );
};

export default ProjectsPage;
