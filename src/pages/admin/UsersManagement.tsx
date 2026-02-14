import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Users, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const UsersManagement = () => {
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    const fetch = async () => {
      const { data: profiles } = await supabase.from("profiles").select("*");
      const { data: roles } = await supabase.from("user_roles").select("*");
      const roleMap = new Map((roles || []).map((r: any) => [r.user_id, r.role]));
      setUsers((profiles || []).map((p: any) => ({ ...p, role: roleMap.get(p.user_id) || "unknown" })));
    };
    fetch();
  }, []);

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Users Management</motion.h2>

      {users.length > 0 ? (
        <div className="glass rounded-xl overflow-hidden">
          <table className="w-full">
            <thead><tr className="border-b border-border/50">
              <th className="text-left p-4 text-sm text-muted-foreground font-medium">Name</th>
              <th className="text-left p-4 text-sm text-muted-foreground font-medium">Role</th>
              <th className="text-left p-4 text-sm text-muted-foreground font-medium">Department</th>
              <th className="text-left p-4 text-sm text-muted-foreground font-medium">Joined</th>
            </tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border/30 hover:bg-secondary/30 transition-colors">
                  <td className="p-4 text-sm text-foreground font-medium">{u.full_name || "—"}</td>
                  <td className="p-4"><Badge className="bg-primary/20 text-primary capitalize">{u.role}</Badge></td>
                  <td className="p-4 text-sm text-muted-foreground">{u.department || "—"}</td>
                  <td className="p-4 text-sm text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="glass rounded-xl p-12 text-center">
          <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No users found.</p>
        </div>
      )}
    </div>
  );
};

export default UsersManagement;
