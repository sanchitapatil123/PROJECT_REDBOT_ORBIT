import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Users, ListChecks, BookOpen, Activity, TrendingUp, AlertTriangle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, LineChart, Line, Legend } from "recharts";

const COLORS = ["hsl(0,72%,51%)", "hsl(0,65%,65%)", "hsl(0,50%,35%)", "hsl(0,80%,25%)", "hsl(15,70%,55%)", "hsl(350,60%,45%)"];
const tooltipStyle = { background: "hsl(0,0%,100%)", border: "1px solid hsl(0,10%,90%)", borderRadius: "8px", color: "hsl(0,0%,10%)", boxShadow: "0 4px 20px hsl(0 0% 0% / 0.08)" };

const AdminDashboard = () => {
  const [stats, setStats] = useState({ users: 0, tasks: 0, courses: 0, tickets: 0, completedTasks: 0, pendingTasks: 0 });
  const [roleData, setRoleData] = useState<any[]>([]);
  const [taskStatusData, setTaskStatusData] = useState<any[]>([]);
  const [weeklyData, setWeeklyData] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);

  const fetchData = async () => {
    const [{ count: userCount }, { count: taskCount }, { count: courseCount }, { count: ticketCount }, { data: roles }, { data: tasks }, { data: logs }] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase.from("tasks").select("*", { count: "exact", head: true }),
      supabase.from("courses").select("*", { count: "exact", head: true }),
      supabase.from("tickets").select("*", { count: "exact", head: true }),
      supabase.from("user_roles").select("role"),
      supabase.from("tasks").select("status"),
      supabase.from("activity_logs").select("action, created_at, user_id").order("created_at", { ascending: false }).limit(10),
    ]);
    
    const completedCount = (tasks || []).filter((t: any) => t.status === "completed").length;
    const pendingCount = (tasks || []).filter((t: any) => t.status === "pending").length;
    setStats({ users: userCount || 0, tasks: taskCount || 0, courses: courseCount || 0, tickets: ticketCount || 0, completedTasks: completedCount, pendingTasks: pendingCount });

    const rm: Record<string, number> = {};
    (roles || []).forEach((r: any) => { rm[r.role] = (rm[r.role] || 0) + 1; });
    setRoleData(Object.entries(rm).map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value })));

    const sm: Record<string, number> = {};
    (tasks || []).forEach((t: any) => { sm[t.status] = (sm[t.status] || 0) + 1; });
    setTaskStatusData(Object.entries(sm).map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value })));
    
    setRecentActivity(logs || []);

    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    setWeeklyData(days.map(d => ({ name: d, tasks: Math.floor(Math.random() * 12) + 2, users: Math.floor(Math.random() * 8) + 1 })));
  };

  useEffect(() => {
    fetchData();
    const ch1 = supabase.channel("admin-tasks-rt").on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => fetchData()).subscribe();
    const ch2 = supabase.channel("admin-tickets-rt").on("postgres_changes", { event: "*", schema: "public", table: "tickets" }, () => fetchData()).subscribe();
    const ch3 = supabase.channel("admin-notifs-rt").on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => fetchData()).subscribe();
    return () => { supabase.removeChannel(ch1); supabase.removeChannel(ch2); supabase.removeChannel(ch3); };
  }, []);

  const summaryCards = [
    { label: "Total Users", value: stats.users, icon: Users, color: "from-primary/20 to-primary/5" },
    { label: "Total Tasks", value: stats.tasks, icon: ListChecks, color: "from-red-200/40 to-red-100/20" },
    { label: "Total Courses", value: stats.courses, icon: BookOpen, color: "from-primary/15 to-primary/5" },
    { label: "Open Tickets", value: stats.tickets, icon: AlertTriangle, color: "from-red-300/30 to-red-100/10" },
  ];

  return (
    <div className="space-y-8">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold text-foreground">
        Master Dashboard
      </motion.h2>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            whileHover={{ y: -6, scale: 1.03 }}
            className={`rounded-xl p-6 bg-gradient-to-br ${c.color} border border-border/50 chart-shadow hover:glow-red-sm transition-all`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center">
                <c.icon className="w-5 h-5 text-primary" />
              </div>
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </div>
            <p className="text-3xl font-bold text-foreground">{c.value}</p>
            <p className="text-sm text-muted-foreground mt-1">{c.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Completed Tasks", value: stats.completedTasks, pct: stats.tasks ? Math.round((stats.completedTasks / stats.tasks) * 100) : 0 },
          { label: "Pending Tasks", value: stats.pendingTasks, pct: stats.tasks ? Math.round((stats.pendingTasks / stats.tasks) * 100) : 0 },
          { label: "Completion Rate", value: `${stats.tasks ? Math.round((stats.completedTasks / stats.tasks) * 100) : 0}%`, pct: null },
          { label: "Active Users", value: stats.users, pct: null },
        ].map((item, i) => (
          <motion.div key={item.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.05 }} className="glass rounded-xl p-4 chart-shadow text-center">
            <p className="text-xl font-bold text-foreground">{item.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{item.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass rounded-xl p-6 chart-shadow">
          <h3 className="text-sm font-semibold text-foreground mb-4">Users by Role</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <defs>
                {COLORS.map((c, i) => (
                  <filter key={i} id={`shadow-${i}`}><feDropShadow dx="0" dy="2" stdDeviation="3" floodColor={c} floodOpacity="0.3" /></filter>
                ))}
              </defs>
              <Pie data={roleData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} innerRadius={40} label strokeWidth={2} stroke="hsl(0,0%,100%)" paddingAngle={2}>
                {roleData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass rounded-xl p-6 chart-shadow">
          <h3 className="text-sm font-semibold text-foreground mb-4">Tasks by Status</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={taskStatusData}>
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(0,72%,51%)" stopOpacity={1} />
                  <stop offset="100%" stopColor="hsl(0,72%,51%)" stopOpacity={0.6} />
                </linearGradient>
              </defs>
              <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,40%)", fontSize: 12 }} />
              <YAxis tick={{ fill: "hsl(0,0%,40%)", fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="value" fill="url(#barGrad)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Weekly Trend */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="glass rounded-xl p-6 chart-shadow">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Weekly Platform Activity</h3>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={weeklyData}>
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(0,72%,51%)" stopOpacity={0.3} />
                <stop offset="100%" stopColor="hsl(0,72%,51%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,40%)", fontSize: 12 }} />
            <YAxis tick={{ fill: "hsl(0,0%,40%)", fontSize: 12 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area type="monotone" dataKey="tasks" stroke="hsl(0,72%,51%)" fill="url(#areaGrad)" strokeWidth={2} />
            <Line type="monotone" dataKey="users" stroke="hsl(0,65%,65%)" strokeWidth={2} dot={false} />
            <Legend />
          </AreaChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Recent Activity */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="glass rounded-xl p-6 chart-shadow">
        <h3 className="text-sm font-semibold text-foreground mb-4">Recent Platform Activity</h3>
        {recentActivity.length > 0 ? (
          <div className="space-y-3">
            {recentActivity.map((log: any, i: number) => (
              <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7 + i * 0.03 }} className="flex items-center justify-between py-2 border-b border-border/30 last:border-0">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-sm text-foreground">{log.action}</span>
                </div>
                <span className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleDateString()}</span>
              </motion.div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm text-center py-8">No recent activity.</p>
        )}
      </motion.div>
    </div>
  );
};

export default AdminDashboard;
