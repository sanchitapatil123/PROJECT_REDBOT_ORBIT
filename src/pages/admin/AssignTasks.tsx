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

const AssignTasks = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [form, setForm] = useState({ user_id: "", title: "", description: "", deadline: "" });

  useEffect(() => {
    supabase.from("profiles").select("user_id, full_name").then(({ data }) => setUsers(data || []));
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
      setForm({ user_id: "", title: "", description: "", deadline: "" });
    }
  };

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Assign Tasks</motion.h2>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-6 max-w-lg">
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
    </div>
  );
};

export default AssignTasks;
