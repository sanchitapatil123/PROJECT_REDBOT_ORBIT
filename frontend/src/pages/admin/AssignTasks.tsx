import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Plus, X, Send, AlertTriangle, Clock, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import axios from "axios";
import { cn } from "@/lib/utils";
import { io } from "socket.io-client";
import { soundEngine } from "@/utils/soundEngine";

const SOCKET_URL = "http://localhost:5000";

const AssignTasks = () => {
    const { token } = useAuth();
    const queryClient = useQueryClient();
    const [showForm, setShowForm] = useState(false);
    
    // Form state
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [deadline, setDeadline] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [selectedRole, setSelectedRole] = useState<string>("intern");
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
    const [emergency, setEmergency] = useState(false);
    
    // Timer state
    const [timerDays, setTimerDays] = useState("0");
    const [timerHours, setTimerHours] = useState("0");
    const [timerMinutes, setTimerMinutes] = useState("0");
    const [timerSeconds, setTimerSeconds] = useState("0");
    const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
    
    // Attachment state
    const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
    const [attachmentType, setAttachmentType] = useState<string>("file");
    const [isUploading, setIsUploading] = useState(false);

    const { user } = useAuth();

    useEffect(() => {
        const newSocket = io(SOCKET_URL);
        if (user?.id) newSocket.emit('register', user.id);
        newSocket.on('online_users', (users) => setOnlineUsers(users));
        return () => { newSocket.close(); };
    }, [user]);

    const { data: profiles } = useQuery({
        queryKey: ["assign-profiles"],
        queryFn: async () => {
            const res = await axios.get("http://localhost:5000/api/settings/profiles", { headers: { Authorization: `Bearer ${token}` }});
            return res.data || [];
        },
        enabled: !!token
    });

    const { data: allTasks } = useQuery({
        queryKey: ["admin-all-tasks"],
        queryFn: async () => {
            const res = await axios.get("http://localhost:5000/api/tasks?admin=true", { headers: { Authorization: `Bearer ${token}` }});
            return res.data || [];
        },
        enabled: !!token
    });

    const filteredEmployees = (profiles || []).filter((p: any) => 
        p.role?.toLowerCase() === selectedRole?.toLowerCase()
    );

    const toggleUser = (userId: string) => {
        setSelectedUsers(prev => 
            prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
        );
    };

    const assignTask = useMutation({
        mutationFn: async () => {
            await axios.post("http://localhost:5000/api/tasks", {
                title,
                description,
                deadline: deadline || null,
                start_date: startDate || null,
                end_date: endDate || null,
                user_ids: selectedUsers,
                emergency,
                timer_days: parseInt(timerDays) || 0,
                timer_hours: parseInt(timerHours) || 0,
                timer_minutes: parseInt(timerMinutes) || 0,
                timer_seconds: parseInt(timerSeconds) || 0,
                attachment_url: attachmentUrl,
                attachment_type: attachmentType
            }, { headers: { Authorization: `Bearer ${token}` }});
        },
        onSuccess: () => {
            soundEngine.playSuccess();
            queryClient.invalidateQueries({ queryKey: ["admin-all-tasks"] });
            toast.success(emergency ? "Emergency tasks dispatched!" : "Tasks assigned successfully!");
            setShowForm(false);
            resetForm();
        },
        onError: () => toast.error("Failed to assign tasks"),
    });

    const resetForm = () => {
        setTitle(""); setDescription(""); setDeadline(""); setStartDate(""); setEndDate("");
        setSelectedUsers([]); setEmergency(false);
        setTimerDays("0"); setTimerHours("0"); setTimerMinutes("0"); setTimerSeconds("0");
        setAttachmentUrl(null); setAttachmentType("file");
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);
        
        try {
            const res = await axios.post("http://localhost:5000/api/upload", formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setAttachmentUrl(res.data.url);
            setAttachmentType(type);
            toast.success(`${type.toUpperCase()} Attached Successfully`);
        } catch (err) {
            toast.error("Upload failed");
        } finally {
            setIsUploading(false);
        }
    };

    const statusColors: Record<string, string> = {
        pending: "bg-muted text-muted-foreground",
        in_progress: "bg-yellow-500/15 text-yellow-700",
        completed: "bg-green-500/15 text-green-700",
        delayed: "bg-destructive/15 text-destructive",
        switched: "bg-orange-500/15 text-orange-700",
        quit: "bg-red-500/15 text-red-700",
    };

    return (
        <div className="space-y-6 max-w-5xl">
            <div className="flex justify-between items-center bg-white/40 p-4 rounded-2xl border border-sidebar-border backdrop-blur-md">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <ClipboardList className="w-6 h-6 text-red-600" />
                    Task Management
                </h2>
                <Button onClick={() => setShowForm(!showForm)} className={showForm ? "bg-gray-100 text-gray-600 hover:bg-gray-200" : "bg-red-600 hover:bg-red-700 text-white"}>
                    {showForm ? <><X className="w-4 h-4 mr-1" /> Cancel</> : <><Plus className="w-4 h-4 mr-1" /> Assign New Task</>}
                </Button>
            </div>

            <AnimatePresence>
                {showForm && (
                    <motion.div 
                        initial={{ opacity: 0, height: 0 }} 
                        animate={{ opacity: 1, height: "auto" }} 
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="glass-strong rounded-2xl p-8 space-y-6 shadow-xl border border-sidebar-border bg-white/80">
                            <div>
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Task Information</label>
                                <Input 
                                    placeholder="Enter Task Title..." 
                                    value={title} 
                                    onChange={e => setTitle(e.target.value)} 
                                    className="text-lg font-bold h-14 border-2 focus-visible:ring-red-500 rounded-xl bg-white shadow-inner"
                                />
                            </div>

                            <div className="relative">
                                <Textarea 
                                    placeholder="Enter Task Description..." 
                                    value={description} 
                                    onChange={e => setDescription(e.target.value)} 
                                    rows={4} 
                                    className="w-full border-2 rounded-xl bg-white pb-12 focus-visible:ring-red-500 shadow-inner"
                                />
                                <div className="absolute bottom-2 left-3 flex items-center gap-2 p-1 bg-gray-50/80 rounded-lg border border-gray-100">
                                    <input 
                                        type="file" id="task-file-upload" className="hidden" 
                                        onChange={(e) => handleFileUpload(e, 'file')} 
                                    />
                                    <input 
                                        type="file" id="task-img-upload" className="hidden" accept="image/*" 
                                        onChange={(e) => handleFileUpload(e, 'image')} 
                                    />
                                    <input 
                                        type="file" id="task-vid-upload" className="hidden" accept="video/*" 
                                        onChange={(e) => handleFileUpload(e, 'video')} 
                                    />
                                    
                                    <Button 
                                        size="sm" variant="ghost" className="h-8 px-2 text-gray-500 hover:text-red-600"
                                        onClick={() => document.getElementById('task-file-upload')?.click()}
                                        disabled={isUploading}
                                    >
                                        <Plus className="w-4 h-4 mr-1" /> 
                                        <span className="text-[10px] font-bold uppercase">{isUploading ? 'Uploading...' : 'Add Attachment'}</span>
                                    </Button>
                                    <div className="flex gap-1 border-l pl-2 border-gray-200">
                                        <Button 
                                            size="icon" variant="ghost" className="w-7 h-7 text-gray-400 hover:text-orange-500 font-bold text-[10px]"
                                            onClick={() => document.getElementById('task-img-upload')?.click()}
                                        >IMG</Button>
                                        <Button 
                                            size="icon" variant="ghost" className="w-7 h-7 text-gray-400 hover:text-purple-500 font-bold text-[10px]"
                                            onClick={() => document.getElementById('task-vid-upload')?.click()}
                                        >VID</Button>
                                    </div>
                                    {attachmentUrl && (
                                        <div className="ml-2 px-2 py-1 bg-green-100 text-green-700 text-[9px] font-black uppercase rounded flex items-center gap-1">
                                            <Check className="w-3 h-3" /> Ready
                                            <button onClick={() => setAttachmentUrl(null)} className="ml-1 hover:text-red-600">×</button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-3 block">Target Role</label>
                                        <div className="flex gap-2">
                                            {["intern", "junior", "senior"].map(role => (
                                                <Button 
                                                    key={role} 
                                                    variant={selectedRole === role ? "default" : "outline"}
                                                    onClick={() => { setSelectedRole(role); setSelectedUsers([]); }}
                                                    className={`flex-1 rounded-xl capitalize font-bold transition-all ${selectedRole === role ? 'bg-red-600 hover:bg-red-700 shadow-md transform scale-105' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                                                >
                                                    {role === 'junior' || role === 'senior' ? `${role} Employee` : role}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 block">Select Employees ({selectedUsers.length})</label>
                                            {filteredEmployees.length > 0 && (
                                                <Button 
                                                    variant="ghost" 
                                                    size="sm" 
                                                    className="h-6 text-[9px] font-black uppercase text-red-600 p-0"
                                                    onClick={() => {
                                                        const allIds = filteredEmployees.map((e: any) => e.user_id);
                                                        setSelectedUsers(prev => prev.length === allIds.length ? [] : allIds);
                                                    }}
                                                >
                                                    {selectedUsers.length === filteredEmployees.length ? "Deselect All" : "Select All Role"}
                                                </Button>
                                            )}
                                        </div>
                                        <div className="bg-gray-50/50 rounded-xl border border-gray-100 p-3 max-h-[160px] overflow-y-auto space-y-1 shadow-inner">
                                            {filteredEmployees.length === 0 ? (
                                                <p className="text-center py-4 text-xs text-gray-400 font-medium italic">No employees found for this role</p>
                                            ) : (
                                                filteredEmployees.map((p: any) => (
                                                    <div 
                                                        key={p.user_id} 
                                                        className={cn(
                                                            "flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-all border",
                                                            selectedUsers.includes(p.user_id) ? 'bg-red-50 border-red-100 shadow-sm' : 'hover:bg-white border-transparent'
                                                        )}
                                                        onClick={() => toggleUser(p.user_id)}
                                                    >
                                                        <div className={cn(
                                                            "w-5 h-5 rounded border-2 flex items-center justify-center transition-all",
                                                            selectedUsers.includes(p.user_id) ? 'bg-red-600 border-red-600' : 'border-gray-300 bg-white'
                                                        )}>
                                                            {selectedUsers.includes(p.user_id) && <Check className="w-3.5 h-3.5 text-white stroke-[4]" />}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center justify-between">
                                                                <span className={cn("text-sm font-black", selectedUsers.includes(p.user_id) ? 'text-red-700' : 'text-gray-900')}>{p.full_name}</span>
                                                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-tighter bg-gray-100 px-1.5 py-0.5 rounded">{p.department || 'General'}</span>
                                                            </div>
                                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                                <div className={cn("w-1.5 h-1.5 rounded-full", onlineUsers?.includes(p.user_id) ? "bg-green-500" : "bg-black")} />
                                                                <span className={cn("text-[9px] font-black uppercase tracking-widest", onlineUsers?.includes(p.user_id) ? "text-green-500" : "text-black")}>
                                                                    {onlineUsers?.includes(p.user_id) ? "Online" : "Offline"}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Start Date</label>
                                            <Input type="datetime-local" value={startDate} onChange={e => setStartDate(e.target.value)} className="rounded-xl border-gray-200" />
                                        </div>
                                        <div>
                                            <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">End Date</label>
                                            <Input type="datetime-local" value={endDate} onChange={e => setEndDate(e.target.value)} className="rounded-xl border-gray-200" />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Set Countdown Timer</label>
                                        <div className="grid grid-cols-4 gap-2 bg-gray-50 p-3 rounded-xl border border-gray-100 shadow-inner">
                                            <div className="text-center">
                                                <Input type="number" value={timerDays} onChange={e => setTimerDays(e.target.value)} className="text-center font-bold rounded-lg h-10" placeholder="DD" />
                                                <span className="text-[9px] font-black text-gray-400 uppercase">Days</span>
                                            </div>
                                            <div className="text-center">
                                                <Input type="number" value={timerHours} onChange={e => setTimerHours(e.target.value)} className="text-center font-bold rounded-lg h-10" placeholder="HH" />
                                                <span className="text-[9px] font-black text-gray-400 uppercase">Hours</span>
                                            </div>
                                            <div className="text-center">
                                                <Input type="number" value={timerMinutes} onChange={e => setTimerMinutes(e.target.value)} className="text-center font-bold rounded-lg h-10" placeholder="MM" />
                                                <span className="text-[9px] font-black text-gray-400 uppercase">Mins</span>
                                            </div>
                                            <div className="text-center">
                                                <Input type="number" value={timerSeconds} onChange={e => setTimerSeconds(e.target.value)} className="text-center font-bold rounded-lg h-10" placeholder="SS" />
                                                <span className="text-[9px] font-black text-gray-400 uppercase">Secs</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between bg-red-50 p-4 rounded-xl border border-red-100 transition-colors group cursor-pointer" onClick={() => setEmergency(!emergency)}>
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${emergency ? 'bg-red-600 text-white animate-pulse' : 'bg-red-100 text-red-600'}`}>
                                                <AlertTriangle className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-red-700 uppercase tracking-wider">Emergency Protocol</p>
                                                <p className="text-[10px] font-bold text-red-600/70">Enable target beep notification</p>
                                            </div>
                                        </div>
                                        <div className={`w-12 h-6 rounded-full relative transition-all ${emergency ? 'bg-red-600' : 'bg-gray-300'}`}>
                                            <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${emergency ? 'left-7' : 'left-1'}`}></div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <Button 
                                onClick={() => assignTask.mutate()} 
                                disabled={!title || selectedUsers.length === 0 || assignTask.isPending} 
                                className="w-full h-14 bg-gray-900 hover:bg-black text-white text-lg font-bold rounded-xl shadow-lg transition-all hover:scale-[1.01] active:scale-95"
                            >
                                <Send className="w-5 h-5 mr-2" /> Dispatch Tasks to {selectedUsers.length} Employee{selectedUsers.length !== 1 ? 's' : ''}
                            </Button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2 px-1">
                    <div className="h-[2px] flex-1 bg-gradient-to-r from-transparent via-gray-200 to-transparent"></div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Active Task Stream</span>
                    <div className="h-[2px] flex-1 bg-gradient-to-r from-transparent via-gray-200 to-transparent"></div>
                </div>

                {(allTasks || []).length === 0 ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 glass-strong rounded-2xl border border-sidebar-border bg-white/40 shadow-inner">
                        <ClipboardList className="w-16 h-16 mx-auto text-gray-200 mb-4 opacity-50" />
                        <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">No tasks currently assigned</p>
                    </motion.div>
                ) : (
                    (allTasks || []).map((task: any, i: number) => {
                        return (
                            <motion.div key={task.id} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.02 }} className={`glass-strong rounded-2xl p-5 flex items-center justify-between border shadow-sm transition-all hover:shadow-md h-24 bg-white/60 ${task.emergency ? 'border-red-300' : 'border-sidebar-border'}`}>
                                <div className="flex items-center gap-5 flex-1">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${task.emergency ? 'bg-red-100 text-red-600 ring-2 ring-red-100' : statusColors[task.status] || "bg-gray-100 text-gray-400"}`}>
                                        {task.emergency ? <AlertTriangle className="w-6 h-6 animate-pulse" /> : <ClipboardList className="w-6 h-6" />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-3">
                                            <h4 className="font-black text-gray-800 truncate text-lg">{task.title}</h4>
                                            {task.timer_minutes > 0 || task.timer_hours > 0 || task.timer_days > 0 ? (
                                                <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 border border-blue-100 flex items-center gap-1.5 uppercase">
                                                    <Clock className="w-3 h-3"/>
                                                    {task.timer_days > 0 && `${task.timer_days}d `}
                                                    {task.timer_hours > 0 && `${task.timer_hours}h `}
                                                    {task.timer_minutes > 0 && `${task.timer_minutes}m`}
                                                </span>
                                            ) : null}
                                        </div>
                                        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mt-1.5 flex items-center gap-2">
                                            Assigned to: <span className="text-red-600 px-2 py-0.5 bg-red-50 rounded-md border border-red-100">{task.assignee_name || task.user_id}</span>
                                            {task.status === 'switched' && <span className="text-orange-600 ml-2">⚠️ SWITCHED</span>}
                                            {task.status === 'quit' && <span className="text-red-600 ml-2">❌ QUIT</span>}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <span className={`text-[10px] font-black px-4 py-1.5 rounded-xl uppercase tracking-widest shadow-sm border ${statusColors[task.status] || "bg-muted text-gray-500"}`}>
                                        {task.status?.replace("_", " ")}
                                    </span>
                                    {task.switch_reason && <span className="text-[9px] font-bold text-orange-600 w-32 truncate text-right">Reason: {task.switch_reason}</span>}
                                    {task.quit_reason && <span className="text-[9px] font-bold text-red-600 w-32 truncate text-right">Reason: {task.quit_reason}</span>}
                                    {task.time_up_reason && <span className="text-[9px] font-bold text-blue-600 w-32 truncate text-right">Reason: {task.time_up_reason}</span>}
                                </div>
                            </motion.div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default AssignTasks;
