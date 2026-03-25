import { useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Users, Search, Mail, Building2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const UsersManagement = () => {
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("all");

  const { data: profiles } = useQuery({
    queryKey: ["admin-all-profiles"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*");
      return data || [];
    },
  });

  const { data: roles } = useQuery({
    queryKey: ["admin-all-roles"],
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("*");
      return data || [];
    },
  });

  const { data: taskCounts } = useQuery({
    queryKey: ["admin-task-counts"],
    queryFn: async () => {
      const { data } = await supabase.from("tasks").select("user_id, status");
      const counts: Record<string, { total: number; completed: number }> = {};
      (data || []).forEach((t: any) => {
        if (!counts[t.user_id]) counts[t.user_id] = { total: 0, completed: 0 };
        counts[t.user_id].total++;
        if (t.status === "completed") counts[t.user_id].completed++;
      });
      return counts;
    },
  });

  const employees = (profiles || []).map((p: any) => {
    const role = roles?.find((r: any) => r.user_id === p.user_id);
    const tc = taskCounts?.[p.user_id];
    return { ...p, role: (role as any)?.role || "unknown", taskTotal: tc?.total || 0, taskCompleted: tc?.completed || 0 };
  }).filter((e: any) => {
    const matchSearch = e.full_name?.toLowerCase().includes(search.toLowerCase());
    const matchRole = filterRole === "all" || e.role === filterRole;
    return matchSearch && matchRole;
  });

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex gap-2">
          {["all", "intern", "junior", "senior", "admin"].map(r => (
            <Button key={r} size="sm" variant={filterRole === r ? "default" : "outline"} onClick={() => setFilterRole(r)} className="capitalize text-xs">
              {r}
            </Button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total", value: profiles?.length || 0 },
          { label: "Interns", value: roles?.filter((r: any) => r.role === "intern").length || 0 },
          { label: "Junior", value: roles?.filter((r: any) => r.role === "junior").length || 0 },
          { label: "Senior", value: roles?.filter((r: any) => r.role === "senior").length || 0 },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass rounded-xl p-4 text-center">
            <p className="text-xl font-bold text-primary">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-xl p-5 overflow-x-auto">
        {employees.length > 0 ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b border-border/50">
                <th className="pb-3 text-xs text-muted-foreground font-medium">Employee</th>
                <th className="pb-3 text-xs text-muted-foreground font-medium">Department</th>
                <th className="pb-3 text-xs text-muted-foreground font-medium">Role</th>
                <th className="pb-3 text-xs text-muted-foreground font-medium">Tasks</th>
                <th className="pb-3 text-xs text-muted-foreground font-medium">Progress</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp: any, i: number) => (
                <motion.tr key={emp.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <span className="text-xs font-bold text-primary">{emp.full_name?.charAt(0) || "?"}</span>
                      </div>
                      <span className="font-medium">{emp.full_name}</span>
                    </div>
                  </td>
                  <td className="py-3 text-muted-foreground">{emp.department || "—"}</td>
                  <td className="py-3">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize">{emp.role}</span>
                  </td>
                  <td className="py-3">{emp.taskCompleted}/{emp.taskTotal}</td>
                  <td className="py-3">
                    <div className="w-20 bg-muted rounded-full h-2">
                      <div className="bg-primary h-2 rounded-full" style={{ width: `${emp.taskTotal ? (emp.taskCompleted / emp.taskTotal) * 100 : 0}%` }} />
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-center py-12">
            <Users className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">No employees found</p>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default UsersManagement;
