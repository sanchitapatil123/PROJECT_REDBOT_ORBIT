import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";
import { TrendingUp, Activity } from "lucide-react";

const COLORS = ["hsl(0,72%,51%)", "hsl(0,65%,65%)", "hsl(0,50%,35%)", "hsl(0,0%,70%)"];

const tooltipStyle = { background: "hsl(0,0%,100%)", border: "1px solid hsl(0,10%,90%)", borderRadius: "8px", color: "hsl(0,0%,10%)", boxShadow: "0 4px 20px hsl(0 0% 0% / 0.08)" };

const DashboardPage = () => {
  const { user } = useAuth();
  const [taskData, setTaskData] = useState<any[]>([]);
  const [courseData, setCourseData] = useState<any[]>([]);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [weeklyData, setWeeklyData] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const [{ data: tasks }, { data: courses }, { data: logs }] = await Promise.all([
        supabase.from("tasks").select("status").eq("user_id", user.id),
        supabase.from("course_progress").select("progress, course_id").eq("user_id", user.id),
        supabase.from("activity_logs").select("action, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(8),
      ]);

      const statusMap: Record<string, number> = {};
      (tasks || []).forEach((t: any) => { statusMap[t.status] = (statusMap[t.status] || 0) + 1; });
      setTaskData(Object.entries(statusMap).map(([name, value]) => ({ name, value })));

      setCourseData((courses || []).map((c: any, i: number) => ({ name: `Course ${i + 1}`, progress: c.progress })));
      setRecentLogs(logs || []);

      // Generate weekly mock activity data
      const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      setWeeklyData(days.map(d => ({ name: d, activity: Math.floor(Math.random() * 8) + 1, hours: Math.floor(Math.random() * 4) + 1 })));
    };
    fetchData();

    const channel = supabase.channel("dashboard-realtime").on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `user_id=eq.${user.id}` }, () => fetchData()).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  return (
    <div className="space-y-8">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold text-foreground">
        Analytics Dashboard
      </motion.h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task Status Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-6 chart-shadow">
          <h3 className="text-sm font-semibold text-foreground mb-4">Task Status Breakdown</h3>
          {taskData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={taskData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={40} label strokeWidth={2} stroke="hsl(0,0%,100%)">
                  {taskData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-muted-foreground text-sm text-center py-12">No tasks yet.</p>
          )}
        </motion.div>

        {/* Course Progress Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-xl p-6 chart-shadow">
          <h3 className="text-sm font-semibold text-foreground mb-4">Course Progress</h3>
          {courseData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={courseData}>
                <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,40%)", fontSize: 12 }} />
                <YAxis tick={{ fill: "hsl(0,0%,40%)", fontSize: 12 }} domain={[0, 100]} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="progress" fill="hsl(0,72%,51%)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-muted-foreground text-sm text-center py-12">No course progress yet.</p>
          )}
        </motion.div>
      </div>

      {/* Weekly Activity */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-xl p-6 chart-shadow">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Weekly Activity</h3>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={weeklyData}>
            <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,40%)", fontSize: 12 }} />
            <YAxis tick={{ fill: "hsl(0,0%,40%)", fontSize: 12 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <defs>
              <linearGradient id="redGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(0,72%,51%)" stopOpacity={0.3} />
                <stop offset="100%" stopColor="hsl(0,72%,51%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="activity" stroke="hsl(0,72%,51%)" fill="url(#redGradient)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Recent Activity */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass rounded-xl p-6 chart-shadow">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Recent Activity</h3>
        </div>
        {recentLogs.length > 0 ? (
          <div className="space-y-3">
            {recentLogs.map((log: any, i: number) => (
              <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.05 }} className="flex items-center justify-between py-2 border-b border-border/30 last:border-0">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary" />
                  <span className="text-sm text-foreground">{log.action}</span>
                </div>
                <span className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleDateString()}</span>
              </motion.div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm text-center py-8">No activity logged yet.</p>
        )}
      </motion.div>
    </div>
  );
};

export default DashboardPage;
