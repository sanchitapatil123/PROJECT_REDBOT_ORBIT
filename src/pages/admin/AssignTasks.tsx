import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ListChecks, Trash2 } from "lucide-react";

const AssignTasks = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [form, setForm] = useState({ user_id: "", title: "", description: "", deadline: "" });

  useEffect(() => {
    supabase.from("profiles").select("user_id, full_name").then(({ data }) => setUsers(data || []));
    supabase.from("tasks").select("*").order("created_at", { ascending: false }).limit(20)
      .then(({ data }) => setTasks(data || []));
  }, []);

  const assign = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("tasks").insert({
      user_id: form.user_id,
      title: form.title,
      description: form.description,
      deadline: form.deadline || null,
      assigned_by: user?.id,
    });
    if (!error) {
      toast({ title: "Task assigned!" });
      // Also create notification
      await supabase.from("notifications").insert({
        user_id: form.user_id,
        title: "New Task Assigned",
        message: `You've been assigned: "${form.title}"`,
        type: "task",
      });
      setForm({ user_id: "", title: "", description: "", deadline: "" });
      const { data } = await supabase.from("tasks").select("*").order("created_at", { ascending: false }).limit(20);
      setTasks(data || []);
    }
  };

  const deleteTask = async (id: string) => {
    await supabase.from("tasks").delete().eq("id", id);
    setTasks(prev => prev.filter(t => t.id !== id));
    toast({ title: "Task deleted" });
  };

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Assign Tasks</motion.h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-6">
          <h3 className="font-display text-sm font-semibold text-foreground mb-4">Create New Task</h3>
          <form onSubmit={assign} className="space-y-4">
            <div>
              <Label>Assign To</Label>
              <Select value={form.user_id} onValueChange={(v) => setForm({ ...form, user_id: v })}>
                <SelectTrigger className="bg-secondary/50 border-border/60"><SelectValue placeholder="Select user" /></SelectTrigger>
                <SelectContent>{users.map((u) => <SelectItem key={u.user_id} value={u.user_id}>{u.full_name || u.user_id}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Task Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="bg-secondary/50 border-border/60" /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary/50 border-border/60" /></div>
            <div><Label>Deadline</Label><Input type="datetime-local" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="bg-secondary/50 border-border/60" /></div>
            <Button type="submit" className="w-full glow-red">Assign Task</Button>
          </form>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-xl p-6">
          <h3 className="font-display text-sm font-semibold text-foreground mb-4">Recent Tasks ({tasks.length})</h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {tasks.map(task => (
              <div key={task.id} className="bg-secondary/30 rounded-lg p-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 flex-1">
                  <ListChecks className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{task.title}</p>
                    <p className="text-xs text-muted-foreground capitalize">{task.status} • {task.progress}%</p>
                    {task.deadline && <p className="text-xs text-muted-foreground">Due: {new Date(task.deadline).toLocaleDateString()}</p>}
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => deleteTask(task.id)} className="text-destructive hover:text-destructive">
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}
            {tasks.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No tasks yet.</p>}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AssignTasks;
