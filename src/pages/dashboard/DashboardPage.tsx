import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import {
  ListChecks, CheckCircle2, Clock, AlertTriangle,
  BookOpen, TrendingUp, Activity, BarChart3
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, BarChart, Bar } from "recharts";

const COLORS = ["hsl(142, 71%, 45%)", "hsl(48, 96%, 53%)", "hsl(0, 72%, 51%)", "hsl(0, 0%, 70%)"];

const DashboardPage = () => {
  const { user, role } = useAuth();

  const { data: tasks } = useQuery({
    queryKey: ["dash-tasks", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase.from("tasks").select("*").eq("user_id", user.id);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const { data: courses } = useQuery({
    queryKey: ["dash-courses", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase.from("course_progress").select("*").eq("user_id", user.id);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const { data: activityLogs } = useQuery({
    queryKey: ["dash-activity", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase.from("activity_logs").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const completed = tasks?.filter(t => t.status === "completed").length || 0;
  const pending = tasks?.filter(t => t.status === "pending" || t.status === "in_progress").length || 0;
  const delayed = tasks?.filter(t => t.status === "delayed").length || 0;
  const total = tasks?.length || 0;
  const completionRate = total ? Math.round((completed / total) * 100) : 0;

  const coursesCompleted = courses?.filter(c => c.completed).length || 0;
  const totalCourses = courses?.length || 0;
  const courseRate = totalCourses ? Math.round((coursesCompleted / totalCourses) * 100) : 0;

  const productivity = total ? Math.round(((completed) / Math.max(total, 1)) * 100) : 0;

  const pieData = [
    { name: "Completed", value: completed || 0 },
    { name: "Pending", value: pending || 0 },
    { name: "Delayed", value: delayed || 0 },
  ].filter(d => d.value > 0);

  const weeklyData = [
    { day: "Mon", tasks: 3 }, { day: "Tue", tasks: 5 }, { day: "Wed", tasks: 2 },
    { day: "Thu", tasks: 7 }, { day: "Fri", tasks: 4 }, { day: "Sat", tasks: 1 }, { day: "Sun", tasks: 0 },
  ];

  const cards = [
    { icon: ListChecks, label: "Total Tasks", value: total, color: "text-primary", bg: "bg-primary/10" },
    { icon: CheckCircle2, label: "Completed", value: completed, color: "text-green-600", bg: "bg-green-500/10" },
    { icon: Clock, label: "Pending", value: pending, color: "text-yellow-600", bg: "bg-yellow-500/10" },
    { icon: AlertTriangle, label: "Delayed", value: delayed, color: "text-destructive", bg: "bg-destructive/10" },
    { icon: BookOpen, label: "Courses", value: totalCourses, color: "text-primary", bg: "bg-primary/10" },
    { icon: TrendingUp, label: "Productivity", value: `${productivity}%`, color: "text-green-600", bg: "bg-green-500/10" },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            whileHover={{ y: -4 }}
            className="glass rounded-xl p-4 text-center"
          >
            <div className={`w-10 h-10 rounded-lg mx-auto mb-2 flex items-center justify-center ${card.bg}`}>
              <card.icon className={`w-5 h-5 ${card.color}`} />
            </div>
            <p className="text-xl font-bold">{card.value}</p>
            <p className="text-xs text-muted-foreground">{card.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Task Distribution Pie */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-xl p-5"
        >
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" /> Task Distribution
          </h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={5} dataKey="value">
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-muted-foreground">No task data yet</div>
          )}
          <div className="flex gap-4 justify-center mt-2">
            {pieData.map((d, i) => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                {d.name}
              </div>
            ))}
          </div>
        </motion.div>

        {/* Weekly Productivity Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="glass rounded-xl p-5"
        >
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" /> Weekly Trend
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={weeklyData}>
              <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="hsl(0, 0%, 60%)" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(0, 0%, 60%)" />
              <Tooltip />
              <Line type="monotone" dataKey="tasks" stroke="hsl(0, 72%, 51%)" strokeWidth={2} dot={{ fill: "hsl(0, 72%, 51%)" }} />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Progress Bars */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass rounded-xl p-5"
        >
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" /> Progress
          </h3>
          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted-foreground">Task Completion</span>
                <span className="font-medium">{completionRate}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2.5">
                <motion.div initial={{ width: 0 }} animate={{ width: `${completionRate}%` }} transition={{ delay: 0.5, duration: 0.8 }} className="bg-primary h-2.5 rounded-full" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted-foreground">Course Completion</span>
                <span className="font-medium">{courseRate}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2.5">
                <motion.div initial={{ width: 0 }} animate={{ width: `${courseRate}%` }} transition={{ delay: 0.6, duration: 0.8 }} className="bg-green-500 h-2.5 rounded-full" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted-foreground">Productivity Score</span>
                <span className="font-medium">{productivity}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2.5">
                <motion.div initial={{ width: 0 }} animate={{ width: `${productivity}%` }} transition={{ delay: 0.7, duration: 0.8 }} className="bg-yellow-500 h-2.5 rounded-full" />
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Activity Log */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="glass rounded-xl p-5"
      >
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
                  <p className="text-xs text-muted-foreground">
                    {new Date(log.created_at).toLocaleString()}
                  </p>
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

export default DashboardPage;
