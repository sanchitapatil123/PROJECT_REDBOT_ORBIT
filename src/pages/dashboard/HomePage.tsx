import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { ListChecks, BookOpen, Clock, Sparkles, TrendingUp, Activity, Target, Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const quotes = [
  "The only way to do great work is to love what you do.",
  "Learning never exhausts the mind.",
  "Success is the sum of small efforts repeated day in and day out.",
  "The expert in anything was once a beginner.",
  "Stay hungry, stay foolish.",
];

const HomePage = () => {
  const { profile, user, role } = useAuth();
  const [stats, setStats] = useState({ tasks: 0, totalTasks: 0, courseProgress: 0, learningTime: 0, pendingNotifs: 0 });
  const [recentTasks, setRecentTasks] = useState<any[]>([]);
  const [quote] = useState(quotes[Math.floor(Math.random() * quotes.length)]);

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      const [
        { count: taskCount },
        { count: totalTaskCount },
        { data: progress },
        { count: notifCount },
        { data: recent },
      ] = await Promise.all([
        supabase.from("tasks").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "completed"),
        supabase.from("tasks").select("*", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("course_progress").select("progress, time_spent_minutes").eq("user_id", user.id),
        supabase.from("notifications").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("read", false),
        supabase.from("tasks").select("title, status, deadline").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5),
      ]);
      const avgProgress = progress?.length ? Math.round(progress.reduce((a, b) => a + (b as any).progress, 0) / progress.length) : 0;
      const totalTime = progress?.reduce((a, b) => a + ((b as any).time_spent_minutes || 0), 0) || 0;
      setStats({ tasks: taskCount || 0, totalTasks: totalTaskCount || 0, courseProgress: avgProgress, learningTime: totalTime, pendingNotifs: notifCount || 0 });
      setRecentTasks(recent || []);
    };
    fetchStats();

    // Realtime updates for tasks
    const taskChannel = supabase.channel("home-tasks").on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `user_id=eq.${user.id}` }, () => fetchStats()).subscribe();
    const notifChannel = supabase.channel("home-notifs").on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, () => fetchStats()).subscribe();

    return () => { supabase.removeChannel(taskChannel); supabase.removeChannel(notifChannel); };
  }, [user]);

  const cards = [
    { label: "Tasks Completed", value: `${stats.tasks}/${stats.totalTasks}`, icon: ListChecks, color: "text-primary" },
    { label: "Course Progress", value: `${stats.courseProgress}%`, icon: BookOpen, color: "text-red-light" },
    { label: "Learning Time", value: `${Math.round(stats.learningTime / 60)}h ${stats.learningTime % 60}m`, icon: Clock, color: "text-primary" },
    { label: "Unread Notifications", value: stats.pendingNotifs, icon: Bell, color: "text-red-light" },
  ];

  const productivity = stats.totalTasks > 0 ? Math.round((stats.tasks / stats.totalTasks) * 100) : 0;

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <h2 className="text-3xl font-bold text-foreground">
          Welcome back, <span className="text-gradient-red">{profile?.full_name || "User"}</span>
        </h2>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Sparkles className="w-4 h-4 text-primary" />
          <p className="italic text-sm">{quote}</p>
        </div>
        {role && <span className="inline-block text-xs px-3 py-1 rounded-full bg-primary/10 text-primary font-medium capitalize">{role} Panel</span>}
      </motion.div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 * i }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="glass rounded-xl p-6 hover:glow-red-sm transition-all duration-300 chart-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <card.icon className={`w-6 h-6 ${card.color}`} />
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-sm text-muted-foreground mt-1">{card.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Productivity & Recent Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="glass rounded-xl p-6 chart-shadow">
          <div className="flex items-center gap-2 mb-4">
            <Target className="w-5 h-5 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Productivity Score</h3>
          </div>
          <div className="flex items-center gap-6">
            <div className="relative w-24 h-24">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" fill="none" stroke="hsl(0 10% 90%)" strokeWidth="8" />
                <motion.circle
                  cx="50" cy="50" r="40" fill="none" stroke="hsl(0 72% 51%)" strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={`${productivity * 2.51} 251`}
                  initial={{ strokeDasharray: "0 251" }}
                  animate={{ strokeDasharray: `${productivity * 2.51} 251` }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-foreground">{productivity}%</span>
            </div>
            <div className="space-y-2 text-sm">
              <p className="text-muted-foreground">{stats.tasks} tasks done</p>
              <p className="text-muted-foreground">{stats.totalTasks - stats.tasks} remaining</p>
              <p className="text-muted-foreground">{stats.courseProgress}% course avg</p>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="glass rounded-xl p-6 chart-shadow">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Recent Tasks</h3>
          </div>
          {recentTasks.length > 0 ? (
            <div className="space-y-3">
              {recentTasks.map((task, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7 + i * 0.05 }} className="flex items-center justify-between py-2 border-b border-border/30 last:border-0">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${task.status === "completed" ? "bg-green-500" : task.status === "in-progress" ? "bg-yellow-500" : "bg-primary"}`} />
                    <span className="text-sm text-foreground">{task.title}</span>
                  </div>
                  <span className="text-xs text-muted-foreground capitalize">{task.status}</span>
                </motion.div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm text-center py-8">No tasks yet. Admin will assign tasks soon.</p>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default HomePage;
