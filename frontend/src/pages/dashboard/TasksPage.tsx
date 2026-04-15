import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ListChecks, Play, CheckCircle2, Clock, AlertTriangle, Search, ChevronDown, BellRing, Plus, X, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { toast } from "sonner";
import axios from "axios";

const statusColors: Record<string, string> = {
    pending: "bg-gray-100 text-gray-500",
    in_progress: "bg-yellow-100 text-yellow-700",
    completed: "bg-green-100 text-green-700",
    delayed: "bg-red-100 text-red-700",
    switched: "bg-orange-100 text-orange-700",
    quit: "bg-red-100 text-red-700",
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
            <span className={`px-2 py-1 rounded-lg shadow-sm border ${timeLeft < 60 ? 'bg-red-100 text-red-600 border-red-200 animate-pulse' : 'bg-gray-900 text-white border-gray-800'}`}>
                {d > 0 && `${d}d : `}{h.toString().padStart(2, "0")}h : {m.toString().padStart(2, "0")}m : {s.toString().padStart(2, "0")}s
            </span>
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
            toast.success(`Task marked as ${variables.status}`);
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                    { label: "Assigned", value: stats.total, color: "text-gray-900", bg: "bg-white" },
                    { label: "Pending", value: stats.pending, color: "text-blue-600", bg: "bg-blue-50/50" },
                    { label: "Working", value: stats.inProgress, color: "text-yellow-600", bg: "bg-yellow-50/50" },
                    { label: "Done", value: stats.completed, color: "text-green-600", bg: "bg-green-50/50" },
                ].map((s, i) => (
                    <motion.div key={s.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className={`rounded-2xl border border-sidebar-border shadow-sm p-4 flex flex-col items-center justify-center ${s.bg}`}>
                        <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">{s.label}</p>
                    </motion.div>
                ))}
            </div>

            {/* Controls */}
            <div className="flex flex-col sm:flex-row gap-4 items-center bg-white/40 p-3 rounded-2xl border border-sidebar-border backdrop-blur-md">
                <div className="relative flex-1 w-full min-w-[200px]">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input placeholder="Search your tasks..." value={search} onChange={e => setSearch(e.target.value)} className="pl-11 border-none bg-transparent font-bold" />
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                    {["all", "pending", "in_progress", "completed", "switched", "quit"].map(s => (
                        <Button key={s} size="sm" variant={filterStatus === s ? "default" : "ghost"} onClick={() => setFilterStatus(s)} className={`capitalize text-[10px] font-black rounded-lg h-8 px-4 tracking-tighter ${filterStatus === s ? 'bg-gray-900 text-white' : 'text-gray-500'}`}>
                            {s === "all" ? "All" : s.replace("_", " ")}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Task Grid */}
            <div className="space-y-3">
                {isLoading ? (
                    <div className="text-center py-20 text-gray-400 font-bold uppercase tracking-widest text-xs animate-pulse">Loading Workspace...</div>
                ) : filtered.length === 0 ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 glass rounded-2xl border border-dashed border-gray-300">
                        <ListChecks className="w-12 h-12 mx-auto text-gray-200 mb-3" />
                        <p className="text-gray-400 font-bold uppercase text-[10px]">No active tasks found</p>
                    </motion.div>
                ) : (
                    filtered.map((task: any, i: number) => (
                        <motion.div
                            key={task.id}
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.02 }}
                            className={`glass border rounded-2xl p-4 shadow-sm transition-all hover:bg-white/80 ${selectedTask?.id === task.id ? 'border-red-500/30 ring-4 ring-red-500/5' : 'border-sidebar-border'}`}
                        >
                            <div className="flex items-center justify-between gap-4 cursor-pointer" onClick={() => setSelectedTask(selectedTask?.id === task.id ? null : task)}>
                                <div className="flex items-center gap-4 flex-1">
                                    <div className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center shadow-inner ${statusColors[task.status] || "bg-gray-100"}`}>
                                        {StatusIcon(task.status)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <h4 className="font-black text-gray-900 text-lg tracking-tight truncate uppercase">{task.title}</h4>
                                            {task.has_client_call === 1 && (
                                                <div className="px-2 py-0.5 rounded-full bg-blue-100/50 backdrop-blur-md border border-blue-200 text-[8px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-1 shadow-sm">
                                                    <MessageSquare className="w-2 h-2" /> Call Logged
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-3 mt-1">
                                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{task.id.slice(0, 8)}</p>
                                            <span className={`w-1.5 h-1.5 rounded-full ${task.status === 'in_progress' ? 'bg-green-500 animate-ping' : 'bg-gray-300'}`}></span>
                                            <span className="text-[10px] font-black text-gray-500 uppercase tracking-tighter">{task.status.replace("_", " ")}</span>
                                            {task.extra_time_reason && (
                                                <>
                                                    <span className="w-1 h-1 rounded-full bg-gray-300"></span>
                                                    <span className="text-[9px] font-black text-yellow-600 uppercase tracking-tighter animate-pulse">EXT TIME REQ</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                    {task.status === "in_progress" && (task.timer_minutes > 0 || task.timer_hours > 0 || task.timer_days > 0) && (
                                        <AdvancedTimer task={task} onTimeUp={() => handleTimeUp(task)} />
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
                                                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">Target End</span>
                                                    <p className="text-xs font-bold text-gray-700">{task.deadline ? format(new Date(task.deadline), "MMM d, HH:mm") : "Open-ended"}</p>
                                                </div>
                                                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">Assigned</span>
                                                    <p className="text-xs font-bold text-gray-700">{format(new Date(task.created_at), "MMM d")}</p>
                                                </div>
                                                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 col-span-2">
                                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">Description</span>
                                                    <p className="text-xs font-bold text-gray-600 leading-relaxed italic mb-3">{task.description || "No specific instructions provided."}</p>
                                                    
                                                    {task.attachment_url && (
                                                        <div className="mt-3 p-3 bg-white rounded-xl border border-gray-100 shadow-sm transition-all hover:shadow-md">
                                                            <span className="text-[8px] font-black text-red-600 uppercase tracking-[0.2em] block mb-2">📎 Project Resource</span>
                                                            {task.attachment_type === 'image' ? (
                                                                <img src={task.attachment_url} alt="Task" className="w-full h-auto max-h-48 object-cover rounded-lg mb-2" />
                                                            ) : task.attachment_type === 'video' ? (
                                                                <video src={task.attachment_url} controls className="w-full h-48 rounded-lg mb-2" />
                                                            ) : (
                                                                <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                                                                    <div className="w-8 h-8 bg-red-100 text-red-600 flex items-center justify-center rounded-lg font-black text-[10px]">DOC</div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-[10px] font-bold text-gray-700 truncate">{task.attachment_url.split('/').pop()}</p>
                                                                    </div>
                                                                </div>
                                                            )}
                                                            <Button 
                                                                asChild size="sm" variant="outline" 
                                                                className="w-full h-8 mt-2 rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-red-50 hover:text-red-600"
                                                            >
                                                                <a href={task.attachment_url} download target="_blank" rel="noreferrer">
                                                                    Download Attachment
                                                                </a>
                                                            </Button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex gap-2 flex-wrap sm:flex-nowrap">
                                                {task.status === "pending" && (
                                                    <Button 
                                                        className="flex-1 bg-gray-100 text-gray-600 hover:bg-gray-200 font-black text-xs uppercase tracking-widest h-12 rounded-xl border-b-4 border-gray-300" 
                                                        onClick={() => updateStatus.mutate({ id: task.id, status: "in_progress" })}
                                                    >
                                                        <Play className="w-4 h-4 mr-2" /> Start Task
                                                    </Button>
                                                )}
                                                {task.status === "in_progress" && (
                                                    <Button 
                                                        className="flex-1 bg-green-100 text-green-600 hover:bg-green-200 font-black text-xs uppercase tracking-widest h-12 rounded-xl border-b-4 border-green-300" 
                                                        onClick={() => updateStatus.mutate({ id: task.id, status: "completed" })}
                                                    >
                                                        <CheckCircle2 className="w-4 h-4 mr-2" /> Complete
                                                    </Button>
                                                )}

                                                {task.status === "in_progress" && (
                                                    <Button 
                                                        className={cn(
                                                            "flex-1 font-black text-xs uppercase tracking-widest h-12 rounded-xl border-b-4 transition-all duration-300",
                                                            task.has_client_call === 1 
                                                                ? "bg-blue-600 text-white border-blue-800 hover:bg-blue-700 shadow-lg shadow-blue-200" 
                                                                : "bg-blue-100/50 backdrop-blur-md text-blue-600 border-blue-200 hover:bg-blue-200/50"
                                                        )}
                                                        onClick={() => toggleClientCall.mutate({ id: task.id, has_call: task.has_client_call === 0 })}
                                                    >
                                                        <MessageSquare className="w-4 h-4 mr-2" /> {task.has_client_call === 1 ? "Call Ended" : "Client Call"}
                                                    </Button>
                                                )}

                                                {task.status === "in_progress" && task.has_client_call === 1 && !task.extra_time_reason && (
                                                    <Button 
                                                        className="flex-1 bg-purple-100 text-purple-600 hover:bg-purple-200 font-black text-xs uppercase tracking-widest h-12 rounded-xl border-b-4 border-purple-300 animate-bounce" 
                                                        onClick={() => setExtraTimeConfig({ id: task.id, title: '⏳ REQUEST EXTRA TIME' })}
                                                    >
                                                        <Clock className="w-4 h-4 mr-2" /> Extra Time
                                                    </Button>
                                                )}
                                                
                                                <Button 
                                                    className="flex-1 bg-yellow-100 text-yellow-600 hover:bg-yellow-200 font-black text-xs uppercase tracking-widest h-12 rounded-xl border-b-4 border-yellow-300" 
                                                    onClick={() => setReasonConfig({ id: task.id, type: 'switch', title: '🔄 SWITCH TASK' })}
                                                >
                                                    <Plus className="w-4 h-4 mr-2 rotate-45" /> Switch
                                                </Button>

                                                <Button 
                                                    className="flex-1 bg-red-100 text-red-600 hover:bg-red-200 font-black text-xs uppercase tracking-widest h-12 rounded-xl border-b-4 border-red-300" 
                                                    onClick={() => setReasonConfig({ id: task.id, type: 'quit', title: '🚫 QUIT TASK' })}
                                                >
                                                    <X className="w-4 h-4 mr-2" /> Quit
                                                </Button>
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
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-gray-100">
                            <h3 className="text-xl font-black text-gray-900 mb-2 uppercase tracking-tight">{reasonConfig.title}</h3>
                            <p className="text-xs font-bold text-gray-400 mb-6 uppercase tracking-widest">A reason is required to proceed with this action.</p>
                            
                            <Textarea 
                                autoFocus
                                value={reasonText}
                                onChange={e => setReasonText(e.target.value)}
                                placeholder="State your reason clearly..."
                                className="w-full bg-gray-50 border-2 rounded-2xl p-4 mb-6 min-h-[120px] font-bold focus:ring-red-500"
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
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-gray-100">
                            <h3 className="text-xl font-black text-gray-900 mb-2 uppercase tracking-tight">{extraTimeConfig.title}</h3>
                            <p className="text-xs font-bold text-gray-400 mb-6 uppercase tracking-widest">Explain why you need additional time post-call.</p>
                            
                            <Textarea 
                                autoFocus
                                value={reasonText}
                                onChange={e => setReasonText(e.target.value)}
                                placeholder="State your justification clearly..."
                                className="w-full bg-gray-50 border-2 rounded-2xl p-4 mb-6 min-h-[120px] font-bold focus:ring-purple-500"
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
