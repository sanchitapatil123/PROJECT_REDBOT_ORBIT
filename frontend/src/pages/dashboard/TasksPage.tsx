import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ListChecks, Play, CheckCircle2, Clock, AlertTriangle, Search, ChevronDown, BellRing, Plus, X, MessageSquare, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { toast } from "sonner";
import axios from "axios";

const statusColors: Record<string, string> = {
    pending: "bg-foreground/5 text-muted-foreground",
    in_progress: "bg-red-600 text-white shadow-lg",
    completed: "bg-foreground/10 text-foreground",
    delayed: "bg-red-50 dark:bg-red-900/10 text-red-600 border border-red-100 dark:border-red-500/20",
    switched: "bg-foreground/5 text-muted-foreground",
    quit: "bg-red-600 text-white",
};

const BeepSound = (() => {
    let audioCtx: AudioContext | null = null;
    let oscillator: OscillatorNode | null = null;
    let gainNode: GainNode | null = null;

    return {
        start: () => {
            if (!audioCtx) audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            if (oscillator) return;
            
            oscillator = audioCtx.createOscillator();
            gainNode = audioCtx.createGain();
            
            oscillator.type = "sine";
            oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
            
            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            oscillator.start();
        },
        stop: () => {
            if (oscillator) {
                oscillator.stop();
                oscillator.disconnect();
                oscillator = null;
            }
        }
    };
})();

const AdvancedTimer = ({ task, onTimeUp }: { task: any, onTimeUp: () => void }) => {
    const [timeLeft, setTimeLeft] = useState(0);
    const hasTriggered = useRef(false);

    useEffect(() => {
        const totalSecs = 
            (task.timer_days || 0) * 86400 +
            (task.timer_hours || 0) * 3600 +
            (task.timer_minutes || 0) * 60 +
            (task.timer_seconds || 0);
        
        const startTime = new Date(task.updated_at || task.created_at).getTime();
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const remaining = totalSecs - elapsed;
        
        setTimeLeft(remaining > 0 ? remaining : 0);
        
        if (remaining <= 0 && !hasTriggered.current) {
            hasTriggered.current = true;
            onTimeUp();
        }

        const interval = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(interval);
                    if (!hasTriggered.current) {
                        hasTriggered.current = true;
                        onTimeUp();
                    }
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [task, onTimeUp]);

    const d = Math.floor(timeLeft / 86400);
    const h = Math.floor((timeLeft % 86400) / 3600);
    const m = Math.floor((timeLeft % 3600) / 60);
    const s = timeLeft % 60;

    return (
        <div className="flex items-center gap-2 font-mono font-black text-xs">
            <span className={cn(
                "px-2 py-1 rounded-lg shadow-sm border transition-all duration-500",
                timeLeft === 0 
                  ? "bg-red-600 text-white border-red-700 animate-bounce shadow-red-500/50" 
                  : timeLeft < 60 
                    ? "bg-red-50 dark:bg-red-900/10 text-red-600 border-red-200 dark:border-red-500/20 animate-pulse" 
                    : "bg-foreground text-background border-border"
            )}>
                {d > 0 && `${d}d : `}{h.toString().padStart(2, "0")}h : {m.toString().padStart(2, "0")}m : {s.toString().padStart(2, "0")}s
            </span>
            {timeLeft === 0 && (
                <div className="flex items-center gap-1 text-[10px] text-red-600 animate-pulse uppercase tracking-[0.2em]">
                    <AlertTriangle className="w-3 h-3" /> Breach Protocol Active
                </div>
            )}
        </div>
    );
};

const ClientCallTimer = ({ startTime }: { startTime: string }) => {
    const [seconds, setSeconds] = useState(0);

    useEffect(() => {
        const start = new Date(startTime).getTime();
        const update = () => {
            const now = Date.now();
            setSeconds(Math.floor((now - start) / 1000));
        };
        update();
        const interval = setInterval(update, 1000);
        return () => clearInterval(interval);
    }, [startTime]);

    const format = (s: number) => {
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const sec = s % 60;
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    };

    return (
        <div className="flex items-center gap-2 bg-red-600/10 border border-red-600/20 px-3 py-1 rounded-full">
            <div className="w-2 h-2 bg-red-600 rounded-full animate-ping" />
            <span className="text-[10px] font-black font-mono text-red-600">CALL: {format(seconds)}</span>
        </div>
    );
};

const TasksPage = () => {
    const { token, user } = useAuth();
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState<string>("all");
    const [selectedTask, setSelectedTask] = useState<any>(null);
    const [reasonConfig, setReasonConfig] = useState<{ id: string, type: 'quit' | 'switch' | 'time_up', title: string } | null>(null);
    const [reasonText, setReasonText] = useState("");
    const [isTimeUpActive, setIsTimeUpActive] = useState(false);
    const [extraTimeConfig, setExtraTimeConfig] = useState<{ id: string, title: string } | null>(null);

    const { data: tasks, isLoading } = useQuery({
        queryKey: ["tasks", user?.id],
        queryFn: async () => {
            const res = await axios.get("http://localhost:5000/api/tasks", { headers: { Authorization: `Bearer ${token}` }});
            return res.data || [];
        },
        enabled: !!token,
    });

    const updateStatus = useMutation({
        mutationFn: async ({ id, status }: { id: string; status: string }) => {
            await axios.patch(`http://localhost:5000/api/tasks/${id}/status`, { status }, { headers: { Authorization: `Bearer ${token}` }});
        },
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ["tasks"] });
            if (variables.status === 'quit' || variables.status === 'switched') {
                toast.info(`Request to ${variables.status} submitted for approval`);
            } else {
                toast.success(`Task marked as ${variables.status}`);
            }
        },
    });

    const submitReason = useMutation({
        mutationFn: async () => {
            if (!reasonConfig) return;
            await axios.patch(`http://localhost:5000/api/tasks/${reasonConfig.id}/reason`, 
                { type: reasonConfig.type, reason: reasonText }, 
                { headers: { Authorization: `Bearer ${token}` }}
            );
            
            // If it was quit or switch, also update status
            if (reasonConfig.type === 'quit' || reasonConfig.type === 'switch') {
                const statusMap = { 'quit': 'quit', 'switch': 'switched' };
                await axios.patch(`http://localhost:5000/api/tasks/${reasonConfig.id}/status`, 
                    { status: statusMap[reasonConfig.type] }, 
                    { headers: { Authorization: `Bearer ${token}` }}
                );
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["tasks"] });
            toast.success("Reason submitted successfully");
            if (reasonConfig?.type === 'time_up') {
                BeepSound.stop();
                setIsTimeUpActive(false);
            }
            setReasonConfig(null);
            setReasonText("");
        },
    });

    const toggleClientCall = useMutation({
        mutationFn: async ({ id, has_call }: { id: string; has_call: boolean }) => {
            await axios.patch(`http://localhost:5000/api/tasks/${id}/client-call`, { has_call }, { headers: { Authorization: `Bearer ${token}` }});
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["tasks"] });
            toast.success("Client call logged successfully");
        },
    });

    const submitExtraTime = useMutation({
        mutationFn: async () => {
            if (!extraTimeConfig) return;
            await axios.patch(`http://localhost:5000/api/tasks/${extraTimeConfig.id}/extra-time`, 
                { reason: reasonText }, 
                { headers: { Authorization: `Bearer ${token}` }}
            );
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["tasks"] });
            toast.success("Extra time request submitted");
            setExtraTimeConfig(null);
            setReasonText("");
        },
    });

    const handleTimeUp = (task: any) => {
        if (task.status === 'in_progress' && !isTimeUpActive && !reasonConfig && !task.time_up_reason) {
            setIsTimeUpActive(true);
            BeepSound.start();
            setReasonConfig({ 
                id: task.id, 
                type: 'time_up', 
                title: '⏱️ TIME UP! PLEASE PROVIDE A REASON' 
            });
        }
    };

    const StatusIcon = (status: string) => {
        const icons: any = {
            pending: Clock,
            in_progress: Play,
            completed: CheckCircle2,
            delayed: AlertTriangle,
            switched: Plus,
            quit: X
        };
        const Component = icons[status] || Clock;
        return <Component className="w-5 h-5" />;
    };

    const filtered = (tasks || []).filter((t: any) => {
        const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = filterStatus === "all" || t.status === filterStatus;
        return matchesSearch && matchesStatus;
    });

    const stats = {
        total: tasks?.length || 0,
        completed: tasks?.filter((t: any) => t.status === "completed").length || 0,
        inProgress: tasks?.filter((t: any) => t.status === "in_progress").length || 0,
        pending: tasks?.filter((t: any) => t.status === "pending").length || 0,
    };

    return (
        <div className="space-y-6 w-full flex-1">
            {/* Stats Header */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: "Assigned", value: stats.total, color: "text-foreground", bg: "bg-white" },
                    { label: "Pending", value: stats.pending, color: "text-muted-foreground", bg: "bg-white" },
                    { label: "Working", value: stats.inProgress, color: "text-red-600", bg: "bg-white" },
                    { label: "Done", value: stats.completed, color: "text-foreground", bg: "bg-white" },
                ].map((s, i) => (
                    <motion.div 
                        key={s.label} 
                        initial={{ opacity: 0, y: 15 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        transition={{ delay: i * 0.05 }} 
                        className={cn(
                            "rounded-2xl border border-white/10 p-5 flex flex-col items-center justify-center transition-all hover:scale-105",
                            s.bg
                        )}
                    >
                        <p className={`text-3xl font-black ${s.color}`}>{s.value}</p>
                        <p className="text-[10px] font-black opacity-40 uppercase tracking-widest mt-1">{s.label}</p>
                    </motion.div>
                ))}
            </div>

            {/* Controls */}
            <div className="flex flex-col sm:flex-row gap-4 items-center bg-white p-3 rounded-2xl border border-border shadow-xl overflow-hidden">
                <div className="relative flex-1 w-full min-w-[200px]">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
                    <Input placeholder="Search your tasks..." value={search} onChange={e => setSearch(e.target.value)} className="pl-11 border-none bg-transparent font-black text-foreground placeholder:text-foreground/20" />
                </div>
                <div className="flex gap-2 p-1 bg-foreground/5 rounded-xl">
                    {["all", "pending", "in_progress", "completed", "switched", "quit"].map(s => (
                        <Button 
                            key={s} size="sm" 
                            variant={filterStatus === s ? "default" : "ghost"} 
                            onClick={() => setFilterStatus(s)} 
                            className={cn(
                                "capitalize text-[10px] font-black rounded-lg h-8 px-4 tracking-tighter transition-all",
                                filterStatus === s ? 'bg-red-600 text-white shadow-lg shadow-red-500/30' : 'text-foreground/40 hover:text-foreground hover:bg-foreground/10'
                            )}
                        >
                            {s === "all" ? "All" : s.replace("_", " ")}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Task Grid */}
            <div className="space-y-3">
                {isLoading ? (
                    <div className="text-center py-20 text-muted-foreground font-bold uppercase tracking-widest text-xs animate-pulse">Loading Workspace...</div>
                ) : filtered.length === 0 ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 bg-white rounded-2xl border border-dashed border-border">
                        <ListChecks className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                        <p className="text-muted-foreground font-bold uppercase text-[10px]">No active tasks found</p>
                    </motion.div>
                ) : (
                    filtered.map((task: any, i: number) => (
                        <motion.div
                            key={task.id}
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.02 }}
                            className={cn(
                                "bg-white border rounded-2xl p-5 shadow-xl transition-all hover:bg-foreground/5 duration-300",
                                selectedTask?.id === task.id ? "red-aura-shadow border-red-500/40 ring-2 ring-red-500/10" : "border-border"
                            )}
                        >
                            <div className="flex items-center justify-between gap-4 cursor-pointer" onClick={() => setSelectedTask(selectedTask?.id === task.id ? null : task)}>
                                <div className="flex items-center gap-5 flex-1">
                                    <div className={cn(
                                        "w-14 h-14 shrink-0 rounded-[22px] flex items-center justify-center border border-border",
                                        task.status === 'completed' ? 'bg-foreground text-background' : 
                                        task.status === 'in_progress' ? 'bg-red-600 text-white shadow-xl shadow-red-500/20' : 'bg-foreground/5 text-foreground/40'
                                    )}>
                                        {StatusIcon(task.status)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-3">
                                            <h4 className="font-black text-foreground text-lg tracking-tight truncate uppercase leading-none">{task.title}</h4>
                                            {task.has_client_call === 1 && (
                                                <div className="px-2 py-0.5 rounded-full bg-foreground/5 border border-border text-[8px] font-black text-foreground uppercase tracking-widest flex items-center gap-1 shadow-sm">
                                                    <MessageSquare className="w-2 h-2" /> CALL LOGGED
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-4 mt-2">
                                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em]">{String(task.id).padStart(4, '0')}</p>
                                            <span className={`w-1.5 h-1.5 rounded-full ${task.status === 'in_progress' ? 'bg-red-600 animate-pulse' : 'bg-foreground/10'}`}></span>
                                            <span className="text-[10px] font-black text-foreground/40 uppercase tracking-tighter">{task.status.replace("_", " ")}</span>
                                            {task.approval_status !== 'none' && (
                                                <>
                                                    <span className="w-1 h-1 rounded-full bg-black/10"></span>
                                                    <span className="text-[9px] font-black text-orange-500 uppercase tracking-tighter animate-pulse text-glow-orange flex items-center gap-1">
                                                        <Shield className="w-3 h-3" /> PENDING AUTHORIZATION
                                                    </span>
                                                </>
                                            )}
                                            {task.extra_time_reason && (
                                                <>
                                                    <span className="w-1 h-1 rounded-full bg-black/10"></span>
                                                    <span className="text-[9px] font-black text-red-600 uppercase tracking-tighter animate-pulse text-glow-red">EXT TIME REQ</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                    {task.status === "in_progress" && (task.timer_minutes > 0 || task.timer_hours > 0 || task.timer_days > 0) && (
                                        <AdvancedTimer task={task} onTimeUp={() => handleTimeUp(task)} />
                                    )}
                                    {task.status === "in_progress" && task.has_client_call === 1 && (
                                        <ClientCallTimer startTime={task.updated_at || task.created_at} />
                                    )}
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center hover:bg-gray-100 transition-all ${selectedTask?.id === task.id ? "rotate-180 bg-gray-50" : ""}`}>
                                        <ChevronDown className="w-5 h-5 text-gray-400" />
                                    </div>
                                </div>
                            </div>

                            <AnimatePresence>
                                {selectedTask?.id === task.id && (
                                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                        <div className="pt-6 mt-4 border-t border-gray-50 space-y-6">
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                <div className="bg-foreground/5 p-4 rounded-2xl border border-border">
                                                    <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest block mb-1">Target End</span>
                                                    <p className="text-xs font-bold text-foreground/80">{task.deadline ? format(new Date(task.deadline), "MMM d, HH:mm") : "Open-ended"}</p>
                                                </div>
                                                <div className="bg-foreground/5 p-4 rounded-2xl border border-border">
                                                    <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest block mb-1">Assigned</span>
                                                    <p className="text-xs font-bold text-foreground/80">{format(new Date(task.created_at), "MMM d")}</p>
                                                </div>
                                                <div className="bg-foreground/5 p-4 rounded-2xl border border-border col-span-2">
                                                    <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest block mb-1">Description</span>
                                                    <p className="text-xs font-bold text-foreground/60 leading-relaxed  mb-3">{task.description || "No specific instructions provided."}</p>
                                                    
                                                    {task.attachment_url && (
                                                        <div className="mt-3 p-4 bg-foreground/5 rounded-2xl border border-border shadow-xl transition-all hover:bg-foreground/10">
                                                            <span className="text-[8px] font-black text-red-500 uppercase tracking-[0.2em] block mb-3">📎 Project Resource</span>
                                                            {task.attachment_type === 'image' ? (
                                                                <img src={task.attachment_url} alt="Task" className="w-full h-auto max-h-60 object-cover rounded-xl mb-3 shadow-2xl" />
                                                            ) : task.attachment_type === 'video' ? (
                                                                <video src={task.attachment_url} controls className="w-full h-60 rounded-xl mb-3 shadow-2xl" />
                                                            ) : (
                                                                <div className="flex items-center gap-3 p-3 bg-foreground/10 rounded-xl border border-border">
                                                                    <div className="w-10 h-10 bg-red-600/20 text-red-500 flex items-center justify-center rounded-xl font-black text-xs">DOC</div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-[10px] font-bold text-foreground truncate">{task.attachment_url.split('/').pop()}</p>
                                                                    </div>
                                                                </div>
                                                            )}
                                                            <Button 
                                                                asChild size="sm" variant="outline" 
                                                                className="w-full h-10 mt-3 rounded-xl text-[9px] font-black uppercase tracking-widest border-border hover:bg-foreground/10 hover:text-foreground"
                                                            >
                                                                <a href={task.attachment_url} download target="_blank" rel="noreferrer">
                                                                    Download Attachment
                                                                </a>
                                                            </Button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex gap-3 flex-wrap sm:flex-nowrap">
                                                {task.approval_status !== 'none' ? (
                                                    <div className="flex-1 bg-foreground/5 p-4 rounded-2xl border border-dashed border-border text-center">
                                                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ">Action Locked: Awaiting Command Authorization</p>
                                                    </div>
                                                ) : (
                                                    <>
                                                        {task.status === "pending" && (
                                                            <Button 
                                                                className="flex-1 bg-foreground/10 text-foreground hover:bg-foreground/20 font-black text-xs uppercase tracking-widest h-14 rounded-2xl border border-border" 
                                                                onClick={() => updateStatus.mutate({ id: task.id, status: "in_progress" })}
                                                            >
                                                                <Play className="w-4 h-4 mr-2" /> Start Task
                                                            </Button>
                                                        )}
                                                        {task.status === "in_progress" && (
                                                            <Button 
                                                                className="flex-1 bg-green-500/20 text-green-600 hover:bg-green-500/30 font-black text-xs uppercase tracking-widest h-14 rounded-2xl border border-green-500/30" 
                                                                onClick={() => updateStatus.mutate({ id: task.id, status: "completed" })}
                                                            >
                                                                <CheckCircle2 className="w-4 h-4 mr-2" /> Complete
                                                            </Button>
                                                        )}

                                                        {task.status === "in_progress" && (
                                                            <Button 
                                                                className={cn(
                                                                    "flex-1 font-black text-xs uppercase tracking-widest h-14 rounded-2xl border transition-all duration-300",
                                                                    task.has_client_call === 1 
                                                                        ? "bg-red-600 text-white border-red-700 shadow-xl shadow-red-600/30" 
                                                                        : "bg-foreground/5  text-foreground border-border hover:bg-foreground/10"
                                                                )}
                                                                onClick={() => toggleClientCall.mutate({ id: task.id, has_call: task.has_client_call === 0 })}
                                                            >
                                                                <MessageSquare className="w-4 h-4 mr-2" /> {task.has_client_call === 1 ? "End Call" : "Client Call"}
                                                            </Button>
                                                        )}

                                                        {task.status === "in_progress" && task.has_client_call === 1 && !task.extra_time_reason && (
                                                            <Button 
                                                                className="flex-1 bg-purple-600/20 text-purple-500 hover:bg-purple-600/30 font-black text-xs uppercase tracking-widest h-14 rounded-2xl border border-purple-500/30 animate-pulse" 
                                                                onClick={() => setExtraTimeConfig({ id: task.id, title: '⏳ REQUEST EXTRA TIME' })}
                                                            >
                                                                <Clock className="w-4 h-4 mr-2" /> Extra Time
                                                            </Button>
                                                        )}
                                                        
                                                        <Button 
                                                            className="flex-1 bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20 font-black text-xs uppercase tracking-widest h-14 rounded-2xl border border-yellow-500/20" 
                                                            onClick={() => setReasonConfig({ id: task.id, type: 'switch', title: '🔄 SWITCH TASK' })}
                                                        >
                                                            <Plus className="w-4 h-4 mr-2 rotate-45" /> Switch
                                                        </Button>

                                                        <Button 
                                                            className="flex-1 bg-red-500/10 text-red-600 hover:bg-red-500/20 font-black text-xs uppercase tracking-widest h-14 rounded-2xl border border-red-500/20" 
                                                            onClick={() => setReasonConfig({ id: task.id, type: 'quit', title: '🚫 QUIT TASK' })}
                                                        >
                                                            <X className="w-4 h-4 mr-2" /> Quit
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    ))
                )}
            </div>

            {/* Reason Modal */}
            <AnimatePresence>
                {reasonConfig && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 ">
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-background rounded-[32px] p-8 max-w-md w-full shadow-2xl border border-border red-aura-shadow">
                            <h3 className="text-xl font-black text-foreground mb-2 uppercase tracking-tight">{reasonConfig.title}</h3>
                            <p className="text-xs font-bold text-muted-foreground mb-6 uppercase tracking-widest">A reason is required to proceed with this action.</p>
                            
                            <Textarea 
                                autoFocus
                                value={reasonText}
                                onChange={e => setReasonText(e.target.value)}
                                placeholder="State your reason clearly..."
                                className="w-full bg-muted p-5 mb-6 min-h-[140px] font-bold border-border text-foreground placeholder:text-muted-foreground/50"
                            />
                            
                            <div className="flex gap-4">
                                {reasonConfig.type !== 'time_up' && (
                                    <Button variant="ghost" onClick={() => setReasonConfig(null)} className="flex-1 font-black uppercase text-xs text-gray-400">Cancel</Button>
                                )}
                                {reasonConfig.type === 'time_up' && (
                                    <Button variant="ghost" className="flex-1 font-black uppercase text-xs text-red-500 animate-pulse">Okay!</Button>
                                )}
                                <Button 
                                    className="flex-[2] bg-red-600 hover:bg-red-700 text-white font-black uppercase text-sm tracking-widest h-12 rounded-xl shadow-lg shadow-red-200"
                                    onClick={() => submitReason.mutate()}
                                    disabled={!reasonText || submitReason.isPending}
                                >
                                    Submit & Proceed
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
            {/* Extra Time Modal */}
            <AnimatePresence>
                {extraTimeConfig && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 ">
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-background rounded-3xl p-8 max-w-md w-full shadow-2xl border border-border">
                            <h3 className="text-xl font-black text-foreground mb-2 uppercase tracking-tight">{extraTimeConfig.title}</h3>
                            <p className="text-xs font-bold text-muted-foreground mb-6 uppercase tracking-widest">Explain why you need additional time post-call.</p>
                            
                            <Textarea 
                                autoFocus
                                value={reasonText}
                                onChange={e => setReasonText(e.target.value)}
                                placeholder="State your justification clearly..."
                                className="w-full bg-muted border-border border-2 rounded-2xl p-4 mb-6 min-h-[120px] font-bold text-foreground focus:ring-red-500"
                            />
                            
                            <div className="flex gap-4">
                                <Button variant="ghost" onClick={() => { setExtraTimeConfig(null); setReasonText(""); }} className="flex-1 font-black uppercase text-xs text-gray-400">Dismiss</Button>
                                <Button 
                                    className="flex-[2] bg-purple-600 hover:bg-purple-700 text-white font-black uppercase text-sm tracking-widest h-12 rounded-xl shadow-lg shadow-purple-200"
                                    onClick={() => submitExtraTime.mutate()}
                                    disabled={!reasonText || submitExtraTime.isPending}
                                >
                                    Submit Request
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default TasksPage;
