import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import {
  Users, ListChecks, BookOpen, Activity, TrendingUp,
  UserCheck, AlertTriangle, CheckCircle2, Clock, Search
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const COLORS = ["hsl(142, 71%, 45%)", "hsl(48, 96%, 53%)", "hsl(0, 72%, 51%)", "hsl(220, 70%, 55%)"];

const AdminDashboard = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState("");

  const { data: allProfiles } = useQuery({
    queryKey: ["admin-profiles"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*");
      return data || [];
    },
  });

  const { data: allRoles } = useQuery({
    queryKey: ["admin-roles"],
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("*");
      return data || [];
    },
  });

  const { data: allTasks } = useQuery({
    queryKey: ["admin-tasks"],
    queryFn: async () => {
      const { data } = await supabase.from("tasks").select("*");
      return data || [];
    },
  });

  const { data: allCourses } = useQuery({
    queryKey: ["admin-courses-progress"],
    queryFn: async () => {
      const { data } = await supabase.from("course_progress").select("*");
      return data || [];
    },
  });

  const { data: activityLogs } = useQuery({
    queryKey: ["admin-activity"],
    queryFn: async () => {
      const { data } = await supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(20);
      return data || [];
    },
  });

  const totalEmployees = allProfiles?.length || 0;
  const taskCompleted = allTasks?.filter((t: any) => t.status === "completed").length || 0;
  const taskPending = allTasks?.filter((t: any) => t.status === "pending" || t.status === "in_progress").length || 0;
  const taskDelayed = allTasks?.filter((t: any) => t.status === "delayed").length || 0;
  const totalTasks = allTasks?.length || 0;

  const roleDistribution = [
    { name: "Intern", value: allRoles?.filter((r: any) => r.role === "intern").length || 0 },
    { name: "Junior", value: allRoles?.filter((r: any) => r.role === "junior").length || 0 },
    { name: "Senior", value: allRoles?.filter((r: any) => r.role === "senior").length || 0 },
    { name: "Admin", value: allRoles?.filter((r: any) => r.role === "admin").length || 0 },
  ].filter(d => d.value > 0);

  const taskBarData = [
    { label: "Completed", value: taskCompleted },
    { label: "Pending", value: taskPending },
    { label: "Delayed", value: taskDelayed },
  ];

  const stats = [
    { icon: Users, label: "Total Employees", value: totalEmployees, color: "bg-primary/10 text-primary" },
    { icon: ListChecks, label: "Total Tasks", value: totalTasks, color: "bg-primary/10 text-primary" },
    { icon: CheckCircle2, label: "Completed", value: taskCompleted, color: "bg-green-500/10 text-green-600" },
    { icon: Clock, label: "Pending", value: taskPending, color: "bg-yellow-500/10 text-yellow-600" },
    { icon: AlertTriangle, label: "Delayed", value: taskDelayed, color: "bg-destructive/10 text-destructive" },
    { icon: BookOpen, label: "Course Enrollments", value: allCourses?.length || 0, color: "bg-primary/10 text-primary" },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -4 }} className="glass rounded-xl p-4 text-center">
            <div className={`w-10 h-10 rounded-lg mx-auto mb-2 flex items-center justify-center ${s.color}`}>
              <s.icon className="w-5 h-5" />
            </div>
            <p className="text-xl font-bold">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-xl p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" /> Task Overview
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={taskBarData}>
              <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="hsl(0, 0%, 60%)" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(0, 0%, 60%)" />
              <Tooltip />
              <Bar dataKey="value" fill="hsl(0, 72%, 51%)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="glass rounded-xl p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" /> Role Distribution
          </h3>
          {roleDistribution.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={roleDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={5} dataKey="value">
                  {roleDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-muted-foreground">No data</div>
          )}
          <div className="flex gap-4 justify-center mt-2">
            {roleDistribution.map((d, i) => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                {d.name} ({d.value})
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Employee List */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-primary" /> Employees
          </h3>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-8 text-sm" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b border-border/50">
                <th className="pb-2 text-xs text-muted-foreground font-medium">Name</th>
                <th className="pb-2 text-xs text-muted-foreground font-medium">Department</th>
                <th className="pb-2 text-xs text-muted-foreground font-medium">Role</th>
              </tr>
            </thead>
            <tbody>
              {(allProfiles || [])
                .filter((p: any) => p.full_name?.toLowerCase().includes(search.toLowerCase()))
                .map((p: any) => {
                  const role = allRoles?.find((r: any) => r.user_id === p.user_id);
                  return (
                    <tr key={p.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                      <td className="py-2.5 font-medium">{p.full_name}</td>
                      <td className="py-2.5 text-muted-foreground">{p.department || "—"}</td>
                      <td className="py-2.5">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize">
                          {(role as any)?.role || "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Activity Feed */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="glass rounded-xl p-5">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary" /> Recent Activity
        </h3>
        {activityLogs && activityLogs.length > 0 ? (
          <div className="space-y-2">
            {activityLogs.map((log: any) => (
              <div key={log.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/30 transition-colors">
                <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm">{log.action}</p>
                  <p className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No activity recorded yet</p>
        )}
      </motion.div>
    </div>
  );
};

export default AdminDashboard;
