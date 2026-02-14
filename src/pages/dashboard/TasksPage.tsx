import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, Clock, AlertCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";

const statusIcons: Record<string, any> = {
  completed: CheckCircle,
  pending: Clock,
  "in-progress": AlertCircle,
};

const TasksPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tasks, setTasks] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase.from("tasks").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => setTasks(data || []));
  }, [user]);

  const updateTask = async (id: string, status: string, progress: number) => {
    await supabase.from("tasks").update({ status, progress }).eq("id", id);
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status, progress } : t)));
    if (status === "completed") {
      toast({ title: "🎉 YES! You completed successfully!", description: "Great job on finishing this task!" });
    }
  };

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">
        TaskTrack
      </motion.h2>

      {tasks.length > 0 ? (
        <div className="space-y-4">
          {tasks.map((task, i) => {
            const Icon = statusIcons[task.status] || Clock;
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
                  <span>{task.time_spent_minutes} min spent</span>
                </div>
                {task.status !== "completed" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateTask(task.id, "in-progress", Math.min(task.progress + 10, 90))}
                      className="text-xs px-3 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                    >
                      +10% Progress
                    </button>
                    <button
                      onClick={() => updateTask(task.id, "completed", 100)}
                      className="text-xs px-3 py-1 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors"
                    >
                      Mark Complete
                    </button>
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
    </div>
  );
};

export default TasksPage;
