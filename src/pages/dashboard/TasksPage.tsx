import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, Clock, AlertCircle, Play, Pause, Timer, PartyPopper } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent } from "@/components/ui/dialog";

const statusIcons: Record<string, any> = {
  completed: CheckCircle,
  pending: Clock,
  "in-progress": AlertCircle,
};

const TasksPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tasks, setTasks] = useState<any[]>([]);
  const [activeTimer, setActiveTimer] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [celebrationOpen, setCelebrationOpen] = useState(false);
  const [completedTask, setCompletedTask] = useState<string>("");

  useEffect(() => {
    if (!user) return;
    supabase.from("tasks").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => setTasks(data || []));
  }, [user]);

  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const startTimer = (taskId: string) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setActiveTimer(taskId);
    setElapsedSeconds(0);
    timerRef.current = setInterval(() => setElapsedSeconds(prev => prev + 1), 1000);
  };

  const stopTimer = async (taskId: string) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const minutesWorked = Math.max(1, Math.round(elapsedSeconds / 60));
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      const newTime = (task.time_spent_minutes || 0) + minutesWorked;
      await supabase.from("tasks").update({ time_spent_minutes: newTime }).eq("id", taskId);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, time_spent_minutes: newTime } : t));
    }
    setActiveTimer(null);
    setElapsedSeconds(0);
    toast({ title: `⏱️ Logged ${minutesWorked} minute(s) of work!` });
  };

  const updateTask = async (id: string, status: string, progress: number) => {
    await supabase.from("tasks").update({ status, progress }).eq("id", id);
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status, progress } : t));
    if (status === "completed") {
      const task = tasks.find(t => t.id === id);
      setCompletedTask(task?.title || "");
      setCelebrationOpen(true);
      if (activeTimer === id) {
        if (timerRef.current) clearInterval(timerRef.current);
        setActiveTimer(null);
        setElapsedSeconds(0);
      }
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const totalMinutes = tasks.reduce((a, t) => a + (t.time_spent_minutes || 0), 0);
  const completedCount = tasks.filter(t => t.status === "completed").length;
  const productivity = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">
        TaskTrack
      </motion.h2>

      {/* Summary Cards */}
      {tasks.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{completedCount}/{tasks.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Tasks Completed</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-primary">{productivity}%</p>
            <p className="text-xs text-muted-foreground mt-1">Productivity</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{Math.round(totalMinutes / 60)}h {totalMinutes % 60}m</p>
            <p className="text-xs text-muted-foreground mt-1">Total Time</p>
          </motion.div>
        </div>
      )}

      {tasks.length > 0 ? (
        <div className="space-y-4">
          {tasks.map((task, i) => {
            const Icon = statusIcons[task.status] || Clock;
            const isTimerActive = activeTimer === task.id;
            return (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${task.status === "completed" ? "text-green-500" : "text-primary"}`} />
                    <div>
                      <h3 className="font-semibold text-foreground">{task.title}</h3>
                      {task.description && <p className="text-sm text-muted-foreground">{task.description}</p>}
                    </div>
                  </div>
                  {task.deadline && (
                    <span className="text-xs text-muted-foreground">Due: {new Date(task.deadline).toLocaleDateString()}</span>
                  )}
                </div>
                <Progress value={task.progress} className="h-2" />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{task.progress}% complete</span>
                  <div className="flex items-center gap-2">
                    <Timer className="w-3 h-3" />
                    <span>{task.time_spent_minutes || 0} min spent</span>
                    {isTimerActive && <span className="text-primary font-mono font-bold">{formatTime(elapsedSeconds)}</span>}
                  </div>
                </div>
                {task.status !== "completed" && (
                  <div className="flex gap-2 flex-wrap">
                    {!isTimerActive ? (
                      <Button size="sm" variant="outline" onClick={() => startTimer(task.id)}>
                        <Play className="w-3 h-3 mr-1" /> Start Timer
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => stopTimer(task.id)} className="border-primary text-primary">
                        <Pause className="w-3 h-3 mr-1" /> Stop Timer
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => updateTask(task.id, "in-progress", Math.min(task.progress + 10, 90))}>
                      +10% Progress
                    </Button>
                    <Button size="sm" className="glow-red" onClick={() => updateTask(task.id, "completed", 100)}>
                      Mark Complete
                    </Button>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="glass rounded-xl p-12 text-center">
          <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No tasks assigned yet. Your admin will assign tasks to you.</p>
        </div>
      )}

      {/* Celebration Dialog */}
      <Dialog open={celebrationOpen} onOpenChange={setCelebrationOpen}>
        <DialogContent className="bg-card border-border text-center">
          <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-4 py-6">
            <PartyPopper className="w-16 h-16 text-primary mx-auto" />
            <h2 className="font-display text-2xl font-bold text-foreground">🎉 YES! You completed successfully!</h2>
            <p className="text-muted-foreground">Great job finishing <span className="text-primary font-semibold">{completedTask}</span>!</p>
            <p className="text-sm text-muted-foreground">Keep crushing it!</p>
            <Button onClick={() => setCelebrationOpen(false)} className="glow-red">Keep Going</Button>
          </motion.div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TasksPage;
