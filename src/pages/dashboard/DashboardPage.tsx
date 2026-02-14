import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const COLORS = ["hsl(0,72%,51%)", "hsl(0,65%,65%)", "hsl(0,50%,35%)", "hsl(0,0%,40%)"];

const DashboardPage = () => {
  const { user } = useAuth();
  const [taskData, setTaskData] = useState<any[]>([]);
  const [courseData, setCourseData] = useState<any[]>([]);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const [{ data: tasks }, { data: courses }, { data: logs }] = await Promise.all([
        supabase.from("tasks").select("status").eq("user_id", user.id),
        supabase.from("course_progress").select("progress, course_id").eq("user_id", user.id),
        supabase.from("activity_logs").select("action, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5),
      ]);

      // Task status breakdown
      const statusMap: Record<string, number> = {};
      (tasks || []).forEach((t: any) => { statusMap[t.status] = (statusMap[t.status] || 0) + 1; });
      setTaskData(Object.entries(statusMap).map(([name, value]) => ({ name, value })));

      // Course progress
      setCourseData((courses || []).map((c: any, i: number) => ({ name: `Course ${i + 1}`, progress: c.progress })));

      setRecentLogs(logs || []);
    };
    fetch();
  }, [user]);

  return (
    <div className="space-y-8">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">
        Analytics Dashboard
      </motion.h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task Status Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-6">
          <h3 className="font-display text-sm font-semibold text-foreground mb-4">Task Status Breakdown</h3>
          {taskData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={taskData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {taskData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "hsl(0,0%,7%)", border: "1px solid hsl(0,0%,14%)", borderRadius: "8px", color: "white" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-muted-foreground text-sm text-center py-12">No tasks yet. Tasks assigned by admin will appear here.</p>
          )}
        </motion.div>

        {/* Course Progress Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-xl p-6">
          <h3 className="font-display text-sm font-semibold text-foreground mb-4">Course Progress</h3>
          {courseData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={courseData}>
                <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,55%)", fontSize: 12 }} />
                <YAxis tick={{ fill: "hsl(0,0%,55%)", fontSize: 12 }} domain={[0, 100]} />
                <Tooltip contentStyle={{ background: "hsl(0,0%,7%)", border: "1px solid hsl(0,0%,14%)", borderRadius: "8px", color: "white" }} />
                <Bar dataKey="progress" fill="hsl(0,72%,51%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-muted-foreground text-sm text-center py-12">No course progress yet.</p>
          )}
        </motion.div>
      </div>

      {/* Recent Activity */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-xl p-6">
        <h3 className="font-display text-sm font-semibold text-foreground mb-4">Recent Activity</h3>
        {recentLogs.length > 0 ? (
          <div className="space-y-3">
            {recentLogs.map((log: any, i: number) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-border/30 last:border-0">
                <span className="text-sm text-foreground">{log.action}</span>
                <span className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm text-center py-8">No activity logged yet. Your actions will appear here.</p>
        )}
      </motion.div>
    </div>
  );
};

export default DashboardPage;
