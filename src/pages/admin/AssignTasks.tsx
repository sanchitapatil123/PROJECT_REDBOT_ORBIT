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
import { ListChecks, Trash2, Send, Clock, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const AssignTasks = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [form, setForm] = useState({ user_id: "", title: "", description: "", deadline: "" });
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    const [{ data: profiles }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("user_id, full_name, department"),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    const roleMap = new Map((roles || []).map((r: any) => [r.user_id, r.role]));
    setUsers((profiles || []).map((p: any) => ({ ...p, role: roleMap.get(p.user_id) || "unknown" })));

    const { data: taskData } = await supabase.from("tasks").select("*").order("created_at", { ascending: false }).limit(30);
    setTasks(taskData || []);
  };

  useEffect(() => { fetchData(); }, []);

  const assign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.user_id || !form.title) return;
    setLoading(true);

    const selectedUser = users.find(u => u.user_id === form.user_id);
    const { error } = await supabase.from("tasks").insert({
      user_id: form.user_id,
      title: form.title,
      description: form.description || null,
      deadline: form.deadline || null,
      assigned_by: user?.id,
    });

    if (!error) {
      // Send notification to user
      await supabase.from("notifications").insert({
        user_id: form.user_id,
        title: "New Task Assigned",
        message: `You've been assigned: "${form.title}"`,
        type: "task",
      });

      toast({ title: "✅ Task assigned!", description: `Assigned to ${selectedUser?.full_name || "user"} with notification sent.` });
      setForm({ user_id: "", title: "", description: "", deadline: "" });
      fetchData();
    } else {
      toast({ title: "Error assigning task", description: error.message, variant: "destructive" });
    }
    setLoading(false);
  };

  const deleteTask = async (id: string) => {
    await supabase.from("tasks").delete().eq("id", id);
    setTasks(prev => prev.filter(t => t.id !== id));
    toast({ title: "Task deleted" });
  };

  const getUserName = (userId: string) => {
    const u = users.find(u => u.user_id === userId);
    return u?.full_name || "Unknown";
  };

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold text-foreground">
        Assign Tasks
      </motion.h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create Task Form */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-6 chart-shadow">
          <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
            <Send className="w-4 h-4 text-primary" /> Create New Task
          </h3>
          <form onSubmit={assign} className="space-y-4">
            <div>
              <Label className="text-foreground">Assign To Employee</Label>
              <Select value={form.user_id} onValueChange={(v) => setForm({ ...form, user_id: v })}>
                <SelectTrigger className="bg-secondary/50 border-border/60 mt-1">
                  <SelectValue placeholder="Select an employee..." />
                </SelectTrigger>
                <SelectContent>
                  {users.filter(u => u.role !== "admin").map((u) => (
                    <SelectItem key={u.user_id} value={u.user_id}>
                      <div className="flex items-center gap-2">
                        <span>{u.full_name || "Unnamed"}</span>
                        <span className="text-xs text-muted-foreground capitalize">({u.role})</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-foreground">Task Title</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="bg-secondary/50 border-border/60 mt-1" placeholder="Enter task title..." />
            </div>
            <div>
              <Label className="text-foreground">Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary/50 border-border/60 mt-1" placeholder="Describe the task..." rows={3} />
            </div>
            <div>
              <Label className="text-foreground">Deadline</Label>
              <Input type="datetime-local" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="bg-secondary/50 border-border/60 mt-1" />
            </div>
            <Button type="submit" className="w-full glow-red btn-glow" disabled={loading || !form.user_id || !form.title}>
              {loading ? "Assigning..." : "Assign Task"}
            </Button>
          </form>
        </motion.div>

        {/* Recent Tasks */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-xl p-6 chart-shadow">
          <h3 className="text-sm font-semibold text-foreground mb-4">Recent Tasks ({tasks.length})</h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {tasks.map(task => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-secondary/30 rounded-lg p-4 flex items-start justify-between gap-3 hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-start gap-3 flex-1">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${task.status === "completed" ? "bg-green-500/15" : "bg-primary/15"}`}>
                    {task.status === "completed" ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Clock className="w-4 h-4 text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{task.title}</p>
                    <p className="text-xs text-muted-foreground">Assigned to: {getUserName(task.user_id)}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs capitalize">{task.status}</Badge>
                      <span className="text-xs text-muted-foreground">{task.progress}%</span>
                    </div>
                    {task.deadline && <p className="text-xs text-muted-foreground mt-1">Due: {new Date(task.deadline).toLocaleDateString()}</p>}
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => deleteTask(task.id)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                  <Trash2 className="w-3 h-3" />
                </Button>
              </motion.div>
            ))}
            {tasks.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No tasks yet.</p>}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AssignTasks;
