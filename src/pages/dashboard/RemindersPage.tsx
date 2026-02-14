import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Clock, Plus, Check, AlarmClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const RemindersPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reminders, setReminders] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", remind_at: "" });

  useEffect(() => {
    if (!user) return;
    supabase.from("reminders").select("*").eq("user_id", user.id).order("remind_at", { ascending: true })
      .then(({ data }) => setReminders(data || []));
  }, [user]);

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await supabase.from("reminders").insert({ user_id: user.id, ...form });
    toast({ title: "Reminder set!" });
    setOpen(false);
    setForm({ title: "", description: "", remind_at: "" });
    const { data } = await supabase.from("reminders").select("*").eq("user_id", user.id).order("remind_at", { ascending: true });
    setReminders(data || []);
  };

  const markDone = async (id: string) => {
    await supabase.from("reminders").update({ done: true }).eq("id", id);
    setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, done: true } : r)));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Reminders</motion.h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="glow-red"><Plus className="w-4 h-4 mr-2" />New Reminder</Button></DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader><DialogTitle className="font-display">Set Reminder</DialogTitle></DialogHeader>
            <form onSubmit={addReminder} className="space-y-4">
              <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="bg-secondary/50 border-border/60" /></div>
              <div><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary/50 border-border/60" /></div>
              <div><Label>Remind At</Label><Input type="datetime-local" value={form.remind_at} onChange={(e) => setForm({ ...form, remind_at: e.target.value })} required className="bg-secondary/50 border-border/60" /></div>
              <Button type="submit" className="w-full glow-red">Set Reminder</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {reminders.length > 0 ? (
        <div className="space-y-3">
          {reminders.map((r, i) => (
            <motion.div key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              className={`glass rounded-xl p-4 flex items-center justify-between ${r.done ? "opacity-50" : ""}`}>
              <div className="flex items-center gap-3">
                <AlarmClock className={`w-5 h-5 ${r.done ? "text-muted-foreground" : "text-primary"}`} />
                <div>
                  <h3 className={`font-semibold text-sm ${r.done ? "line-through text-muted-foreground" : "text-foreground"}`}>{r.title}</h3>
                  <span className="text-xs text-muted-foreground">{new Date(r.remind_at).toLocaleString()}</span>
                </div>
              </div>
              {!r.done && <button onClick={() => markDone(r.id)} className="text-green-400 hover:text-green-300"><Check className="w-5 h-5" /></button>}
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="glass rounded-xl p-12 text-center">
          <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No reminders set. Create one to stay on track!</p>
        </div>
      )}
    </div>
  );
};

export default RemindersPage;
