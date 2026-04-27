import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { API_BASE, SOCKET_URL } from "@/config";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { Users, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import io from "socket.io-client";

const UsersManagement = () => {
  const { token } = useAuth();
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  useEffect(() => {
    const socket = io(SOCKET_URL);
    socket.on("online_users", (users: string[]) => {
      setOnlineUsers(users);
    });
    return () => {
      socket.disconnect();
    };
  }, []);

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ["admin-users-list"],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return res.data || [];
    },
    enabled: !!token,
  });

  const filteredEmployees = employees.filter((e: any) => {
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
          { label: "Total", value: employees.length },
          { label: "Interns", value: employees.filter((e: any) => e.role === "intern").length },
          { label: "Junior", value: employees.filter((e: any) => e.role === "junior").length },
          { label: "Senior", value: employees.filter((e: any) => e.role === "senior").length },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white rounded-xl p-4 text-center">
            <p className="text-xl font-bold text-primary">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-xl p-5 overflow-x-auto">
        {filteredEmployees.length > 0 ? (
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
              {filteredEmployees.map((emp: any, i: number) => {
                const isOnline = onlineUsers.includes(emp.id);
                const taskTotal = emp.taskTotal || 0;
                const taskCompleted = emp.taskCompleted || 0;
                return (
                <motion.tr key={emp.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }} className="border-b border-sidebar-border hover:bg-gray-50 transition-colors">
                  <td className="py-3">
                    <div className="flex items-center gap-3 relative">
                      <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center relative">
                        <span className="text-sm font-bold text-red-700">{emp.full_name?.charAt(0) || "?"}</span>
                        <div className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white ${isOnline ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-gray-300'}`} title={isOnline ? 'Online' : 'Offline'} />
                      </div>
                      <span className="font-bold text-gray-900">{emp.full_name}</span>
                    </div>
                  </td>
                  <td className="py-3 text-muted-foreground">{emp.department || "—"}</td>
                  <td className="py-3">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize">{emp.role}</span>
                  </td>
                  <td className="py-3">{taskCompleted}/{taskTotal}</td>
                  <td className="py-3">
                    <div className="w-20 bg-muted rounded-full h-2">
                      <div className="bg-primary h-2 rounded-full" style={{ width: `${taskTotal ? (taskCompleted / taskTotal) * 100 : 0}%` }} />
                    </div>
                  </td>
                </motion.tr>
              )})}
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
