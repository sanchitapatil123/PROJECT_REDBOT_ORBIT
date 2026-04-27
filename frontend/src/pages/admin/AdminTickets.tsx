import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const AdminTickets = () => {
  const { token } = useAuth();
  const [tickets, setTickets] = useState<any[]>([]);
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    if (token) {
      axios.get("http://localhost:5000/api/tickets/admin", authHeader)
        .then((res) => setTickets(res.data || []))
        .catch(() => toast.error("Failed to fetch tickets"));
    }
  }, [token]);

  const updateStatus = async (id: string, status: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/tickets/${id}/status`, { status }, authHeader);
      setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
      toast.success("Ticket updated");
    } catch {
      toast.error("Failed to update ticket");
    }
  };

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Support Tickets</motion.h2>
      {tickets.length > 0 ? (
        <div className="space-y-3">
          {tickets.map((t, i) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="bg-white rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-foreground text-sm">{t.subject}</h3>
                  <span className="text-xs text-muted-foreground">By: {t.user_name || "Unknown"}</span>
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
        <div className="bg-white rounded-xl p-12 text-center">
          <Ticket className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No tickets.</p>
        </div>
      )}
    </div>
  );
};

export default AdminTickets;
