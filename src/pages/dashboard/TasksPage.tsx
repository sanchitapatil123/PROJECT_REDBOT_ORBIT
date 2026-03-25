import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ListChecks, Play, CheckCircle2, Clock, AlertTriangle,
  Filter, Search, X, ChevronDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  pending: "bg-muted text-muted-foreground",
  in_progress: "bg-yellow-500/15 text-yellow-700",
  completed: "bg-green-500/15 text-green-700",
  delayed: "bg-destructive/15 text-destructive",
};

const statusIcons: Record<string, any> = {
  pending: Clock,
  in_progress: Play,
  completed: CheckCircle2,
  delayed: AlertTriangle,
};

const TasksPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [selectedTask, setSelectedTask] = useState<any>(null);

  const { data: tasks, isLoading } = useQuery({
    queryKey: ["tasks", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase.from("tasks").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
      return data || [];
    },
    enabled: !!user?.id,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("tasks").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast.success("Task status updated");
    },
  });

  const filtered = (tasks || []).filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === "all" || t.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: tasks?.length || 0,
    completed: tasks?.filter(t => t.status === "completed").length || 0,
    inProgress: tasks?.filter(t => t.status === "in_progress").length || 0,
    delayed: tasks?.filter(t => t.status === "delayed").length || 0,
    pending: tasks?.filter(t => t.status === "pending").length || 0,
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: "Total", value: stats.total, color: "text-primary" },
          { label: "Pending", value: stats.pending, color: "text-muted-foreground" },
          { label: "In Progress", value: stats.inProgress, color: "text-yellow-600" },
          { label: "Completed", value: stats.completed, color: "text-green-600" },
          { label: "Delayed", value: stats.delayed, color: "text-destructive" },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass rounded-xl p-4 text-center">
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex gap-2">
          {["all", "pending", "in_progress", "completed", "delayed"].map(s => (
            <Button key={s} size="sm" variant={filterStatus === s ? "default" : "outline"} onClick={() => setFilterStatus(s)} className="capitalize text-xs">
              {s === "all" ? "All" : s.replace("_", " ")}
            </Button>
          ))}
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading tasks...</div>
        ) : filtered.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12 glass rounded-xl">
            <ListChecks className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">No tasks found</p>
            <p className="text-xs text-muted-foreground mt-1">Tasks assigned by Admin will appear here</p>
          </motion.div>
        ) : (
          filtered.map((task, i) => {
            const StatusIcon = statusIcons[task.status] || Clock;
            return (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                whileHover={{ x: 4 }}
                className="glass rounded-xl p-4 cursor-pointer group"
                onClick={() => setSelectedTask(selectedTask?.id === task.id ? null : task)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${statusColors[task.status]}`}>
                      <StatusIcon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm truncate">{task.title}</h4>
                      <p className="text-xs text-muted-foreground truncate">{task.description || "No description"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {task.deadline && (
                      <span className="text-xs text-muted-foreground hidden md:block">
                        Due: {format(new Date(task.deadline), "MMM d")}
                      </span>
                    )}
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${statusColors[task.status]}`}>
                      {task.status.replace("_", " ")}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${selectedTask?.id === task.id ? "rotate-180" : ""}`} />
                  </div>
                </div>

                <AnimatePresence>
                  {selectedTask?.id === task.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-4 mt-4 border-t border-border/50 space-y-3">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                          <div><span className="text-muted-foreground text-xs">Priority</span><p className="font-medium capitalize">{task.status}</p></div>
                          <div><span className="text-muted-foreground text-xs">Progress</span><p className="font-medium">{task.progress}%</p></div>
                          <div><span className="text-muted-foreground text-xs">Time Spent</span><p className="font-medium">{task.time_spent_minutes} min</p></div>
                          <div><span className="text-muted-foreground text-xs">Created</span><p className="font-medium">{format(new Date(task.created_at), "MMM d, yyyy")}</p></div>
                        </div>
                        {task.description && (
                          <p className="text-sm text-muted-foreground">{task.description}</p>
                        )}
                        <div className="flex gap-2">
                          {task.status === "pending" && (
                            <Button size="sm" onClick={(e) => { e.stopPropagation(); updateStatus.mutate({ id: task.id, status: "in_progress" }); }}>
                              <Play className="w-3 h-3 mr-1" /> Start Task
                            </Button>
                          )}
                          {task.status === "in_progress" && (
                            <Button size="sm" onClick={(e) => { e.stopPropagation(); updateStatus.mutate({ id: task.id, status: "completed" }); }}>
                              <CheckCircle2 className="w-3 h-3 mr-1" /> Complete
                            </Button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default TasksPage;
