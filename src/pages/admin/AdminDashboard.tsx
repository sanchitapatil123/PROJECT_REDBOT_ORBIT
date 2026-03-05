import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Users, ListChecks, BookOpen, Activity, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";

const COLORS = ["hsl(0,72%,51%)", "hsl(0,65%,65%)", "hsl(0,50%,35%)", "hsl(0,80%,25%)"];
const tooltipStyle = { background: "hsl(0,0%,100%)", border: "1px solid hsl(0,10%,90%)", borderRadius: "8px", color: "hsl(0,0%,10%)", boxShadow: "0 4px 20px hsl(0 0% 0% / 0.08)" };

const AdminDashboard = () => {
  const [stats, setStats] = useState({ users: 0, tasks: 0, courses: 0, tickets: 0 });
  const [roleData, setRoleData] = useState<any[]>([]);
  const [taskStatusData, setTaskStatusData] = useState<any[]>([]);

  const fetchData = async () => {
    const [{ count: userCount }, { count: taskCount }, { count: courseCount }, { count: ticketCount }, { data: roles }, { data: tasks }] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase.from("tasks").select("*", { count: "exact", head: true }),
      supabase.from("courses").select("*", { count: "exact", head: true }),
      supabase.from("tickets").select("*", { count: "exact", head: true }),
      supabase.from("user_roles").select("role"),
      supabase.from("tasks").select("status"),
    ]);
    setStats({ users: userCount || 0, tasks: taskCount || 0, courses: courseCount || 0, tickets: ticketCount || 0 });

    const rm: Record<string, number> = {};
    (roles || []).forEach((r: any) => { rm[r.role] = (rm[r.role] || 0) + 1; });
    setRoleData(Object.entries(rm).map(([name, value]) => ({ name, value })));

    const sm: Record<string, number> = {};
    (tasks || []).forEach((t: any) => { sm[t.status] = (sm[t.status] || 0) + 1; });
    setTaskStatusData(Object.entries(sm).map(([name, value]) => ({ name, value })));
  };

  useEffect(() => {
    fetchData();
    const ch1 = supabase.channel("admin-tasks").on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => fetchData()).subscribe();
    const ch2 = supabase.channel("admin-tickets").on("postgres_changes", { event: "*", schema: "public", table: "tickets" }, () => fetchData()).subscribe();
    return () => { supabase.removeChannel(ch1); supabase.removeChannel(ch2); };
  }, []);

  const summaryCards = [
    { label: "Total Users", value: stats.users, icon: Users },
    { label: "Total Tasks", value: stats.tasks, icon: ListChecks },
    { label: "Total Courses", value: stats.courses, icon: BookOpen },
    { label: "Open Tickets", value: stats.tickets, icon: Activity },
  ];

  return (
    <div className="space-y-8">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold text-foreground">Master Dashboard</motion.h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} whileHover={{ y: -4, scale: 1.02 }} className="glass rounded-xl p-6 chart-shadow hover:glow-red-sm transition-all">
            <c.icon className="w-6 h-6 text-primary mb-3" />
            <p className="text-2xl font-bold text-foreground">{c.value}</p>
            <p className="text-sm text-muted-foreground">{c.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-6 chart-shadow">
          <h3 className="text-sm font-semibold text-foreground mb-4">Users by Role</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={roleData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={35} label strokeWidth={2} stroke="hsl(0,0%,100%)">
                {roleData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-xl p-6 chart-shadow">
          <h3 className="text-sm font-semibold text-foreground mb-4">Tasks by Status</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={taskStatusData}>
              <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,40%)", fontSize: 12 }} />
              <YAxis tick={{ fill: "hsl(0,0%,40%)", fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="value" fill="hsl(0,72%,51%)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </div>
  );
};

export default AdminDashboard;
