import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const statusColors: Record<string, string> = { open: "bg-primary/20 text-primary", "in-progress": "bg-yellow-500/20 text-yellow-400", resolved: "bg-green-500/20 text-green-400" };

const AdminTickets = () => {
  const [tickets, setTickets] = useState<any[]>([]);

  useEffect(() => {
    supabase.from("tickets").select("*, profiles!tickets_user_id_fkey(full_name)").order("created_at", { ascending: false })
      .then(({ data }) => setTickets(data || []));
  }, []);

  const updateStatus = async (id: string, status: string) => {
    await supabase.from("tickets").update({ status }).eq("id", id);
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  };

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Support Tickets</motion.h2>
      {tickets.length > 0 ? (
        <div className="space-y-3">
          {tickets.map((t, i) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="glass rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-foreground text-sm">{t.subject}</h3>
                  <span className="text-xs text-muted-foreground">By: {(t.profiles as any)?.full_name || "Unknown"}</span>
                </div>
                <Select value={t.status} onValueChange={(v) => updateStatus(t.id, v)}>
                  <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {t.description && <p className="text-xs text-muted-foreground">{t.description}</p>}
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="glass rounded-xl p-12 text-center">
          <Ticket className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No tickets.</p>
        </div>
      )}
    </div>
  );
};

export default AdminTickets;
