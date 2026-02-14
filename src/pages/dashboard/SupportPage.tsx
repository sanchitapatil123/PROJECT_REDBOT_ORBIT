import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LifeBuoy, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const statusColors: Record<string, string> = { open: "bg-primary/20 text-primary", "in-progress": "bg-yellow-500/20 text-yellow-400", resolved: "bg-green-500/20 text-green-400" };

const SupportPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tickets, setTickets] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ subject: "", description: "" });

  useEffect(() => {
    if (!user) return;
    supabase.from("tickets").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => setTickets(data || []));
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await supabase.from("tickets").insert({ user_id: user.id, ...form });
    toast({ title: "Ticket submitted!" });
    setOpen(false);
    setForm({ subject: "", description: "" });
    const { data } = await supabase.from("tickets").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setTickets(data || []);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Support</motion.h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="glow-red"><Plus className="w-4 h-4 mr-2" />New Ticket</Button></DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader><DialogTitle className="font-display">Create Ticket</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-4">
              <div><Label>Subject</Label><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required className="bg-secondary/50 border-border/60" /></div>
              <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary/50 border-border/60" /></div>
              <Button type="submit" className="w-full glow-red">Submit</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {tickets.length > 0 ? (
        <div className="space-y-3">
          {tickets.map((t, i) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="glass rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-foreground text-sm">{t.subject}</h3>
                <Badge className={statusColors[t.status] || ""}>{t.status}</Badge>
              </div>
              {t.description && <p className="text-xs text-muted-foreground">{t.description}</p>}
              <span className="text-xs text-muted-foreground">{new Date(t.created_at).toLocaleString()}</span>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="glass rounded-xl p-12 text-center">
          <LifeBuoy className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No tickets yet. Create one if you need help.</p>
        </div>
      )}
    </div>
  );
};

export default SupportPage;
