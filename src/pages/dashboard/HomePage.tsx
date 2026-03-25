import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import {
  ListChecks, BookOpen, Bell, Clock, CalendarDays,
  TrendingUp, CheckCircle2, AlertTriangle, ArrowRight,
  Activity, Zap
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

const motivationalQuotes = {
  intern: [
    "{name}, every expert was once a beginner. Keep learning!",
    "{name}, today is another opportunity to grow beyond your limits.",
    "{name}, your curiosity is your greatest strength. Explore boldly!",
    "{name}, small steps every day lead to big achievements.",
  ],
  junior: [
    "{name}, consistency defines your success. Keep pushing!",
    "{name}, your dedication today builds tomorrow's expertise.",
    "{name}, focus on progress, not perfection.",
    "{name}, great things are built one task at a time.",
  ],
  senior: [
    "{name}, leadership is about empowering others to succeed.",
    "{name}, your experience guides the team forward. Lead with vision!",
    "{name}, strategic impact starts with daily excellence.",
    "{name}, inspire through action and lead by example.",
  ],
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
};

const StatCard = ({ icon: Icon, label, value, color, delay }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.4 }}
    whileHover={{ y: -4, scale: 1.02 }}
    className="glass rounded-xl p-5 group cursor-default"
  >
    <div className="flex items-center gap-3 mb-3">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
    <p className="text-2xl font-bold text-foreground">{value}</p>
  </motion.div>
);

const HomePage = () => {
  const { user, role, profile } = useAuth();
  const navigate = useNavigate();
  const name = profile?.full_name || "User";
  const basePath = `/${role}`;

  const quotePool = motivationalQuotes[(role as keyof typeof motivationalQuotes)] || motivationalQuotes.intern;
  const quote = quotePool[Math.floor(Math.random() * quotePool.length)].replace("{name}", name.split(" ")[0]);

  const { data: taskStats } = useQuery({
    queryKey: ["home-task-stats", user?.id],
    queryFn: async () => {
      if (!user?.id) return { total: 0, completed: 0, pending: 0, delayed: 0 };
      const { data } = await supabase.from("tasks").select("status").eq("user_id", user.id);
      const tasks = data || [];
      return {
        total: tasks.length,
        completed: tasks.filter(t => t.status === "completed").length,
        pending: tasks.filter(t => t.status === "pending" || t.status === "in_progress").length,
        delayed: tasks.filter(t => t.status === "delayed").length,
      };
    },
    enabled: !!user?.id,
  });

  const { data: courseStats } = useQuery({
    queryKey: ["home-course-stats", user?.id],
    queryFn: async () => {
      if (!user?.id) return { total: 0, completed: 0 };
      const { data } = await supabase.from("course_progress").select("completed").eq("user_id", user.id);
      const courses = data || [];
      return {
        total: courses.length,
        completed: courses.filter(c => c.completed).length,
      };
    },
    enabled: !!user?.id,
  });

  const { data: notifications } = useQuery({
    queryKey: ["home-notifications", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase.from("notifications").select("*").eq("user_id", user.id).eq("read", false).order("created_at", { ascending: false }).limit(5);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const { data: reminders } = useQuery({
    queryKey: ["home-reminders", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase.from("reminders").select("*").eq("user_id", user.id).eq("done", false).order("remind_at", { ascending: true }).limit(5);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const quickActions = [
    { label: "TaskTrack", icon: ListChecks, path: "tasks", color: "bg-primary/10 text-primary" },
    { label: "Courses", icon: BookOpen, path: "courses", color: "bg-accent text-accent-foreground" },
    { label: "Notifications", icon: Bell, path: "notifications", color: "bg-primary/10 text-primary" },
    { label: "Reminders", icon: Clock, path: "reminders", color: "bg-accent text-accent-foreground" },
    { label: "Calendar", icon: CalendarDays, path: "calendar", color: "bg-primary/10 text-primary" },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-2xl p-6 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-radial-red opacity-50" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs text-muted-foreground">Online</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold mb-1">
            {getGreeting()}, <span className="text-primary">{name.split(" ")[0]}</span>! 👋
          </h2>
          <p className="text-sm text-muted-foreground mb-3">
            {format(new Date(), "EEEE, MMMM d, yyyy")} • Logged in as <span className="text-primary font-medium capitalize">{role}</span>
          </p>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="flex items-start gap-2 bg-primary/5 rounded-lg p-3 border border-primary/10"
          >
            <Zap className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <p className="text-sm text-muted-foreground italic">"{quote}"</p>
          </motion.div>
        </div>
      </motion.div>

      {/* Today's Snapshot */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Today's Snapshot</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={ListChecks} label="Total Tasks" value={taskStats?.total || 0} color="bg-primary/10 text-primary" delay={0.1} />
          <StatCard icon={CheckCircle2} label="Completed" value={taskStats?.completed || 0} color="bg-green-500/10 text-green-600" delay={0.15} />
          <StatCard icon={Activity} label="Pending" value={taskStats?.pending || 0} color="bg-yellow-500/10 text-yellow-600" delay={0.2} />
          <StatCard icon={AlertTriangle} label="Delayed" value={taskStats?.delayed || 0} color="bg-destructive/10 text-destructive" delay={0.25} />
        </div>
      </div>

      {/* Performance + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2 glass rounded-xl p-5"
        >
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" /> Performance Overview
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Task Completion</p>
              <div className="w-full bg-muted rounded-full h-3">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${taskStats?.total ? (taskStats.completed / taskStats.total) * 100 : 0}%` }}
                  transition={{ delay: 0.5, duration: 0.8 }}
                  className="bg-primary h-3 rounded-full"
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {taskStats?.total ? Math.round((taskStats.completed / taskStats.total) * 100) : 0}%
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Course Progress</p>
              <div className="w-full bg-muted rounded-full h-3">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${courseStats?.total ? (courseStats.completed / courseStats.total) * 100 : 0}%` }}
                  transition={{ delay: 0.6, duration: 0.8 }}
                  className="bg-green-500 h-3 rounded-full"
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {courseStats?.total ? Math.round((courseStats.completed / courseStats.total) * 100) : 0}%
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <p className="text-lg font-bold text-primary">{courseStats?.total || 0}</p>
              <p className="text-xs text-muted-foreground">Courses Assigned</p>
            </div>
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <p className="text-lg font-bold text-green-600">{courseStats?.completed || 0}</p>
              <p className="text-xs text-muted-foreground">Courses Done</p>
            </div>
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <p className="text-lg font-bold text-foreground">
                {taskStats?.total ? Math.round(((taskStats.completed) / taskStats.total) * 100) : 0}%
              </p>
              <p className="text-xs text-muted-foreground">Productivity</p>
            </div>
          </div>
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="glass rounded-xl p-5"
        >
          <h3 className="font-semibold mb-4">Quick Actions</h3>
          <div className="space-y-2">
            {quickActions.map((action) => (
              <motion.button
                key={action.path}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate(`${basePath}/${action.path}`)}
                className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${action.color}`}>
                    <action.icon className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-medium">{action.label}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </motion.button>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Notifications & Reminders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass rounded-xl p-5"
        >
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Bell className="w-4 h-4 text-primary" /> Recent Notifications
          </h3>
          {notifications && notifications.length > 0 ? (
            <div className="space-y-2">
              {notifications.map((n: any) => (
                <div key={n.id} className="flex items-start gap-2 p-2 rounded-lg bg-muted/30">
                  <div className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.message}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No new notifications</p>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="glass rounded-xl p-5"
        >
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" /> Upcoming Reminders
          </h3>
          {reminders && reminders.length > 0 ? (
            <div className="space-y-2">
              {reminders.map((r: any) => (
                <div key={r.id} className="flex items-start gap-2 p-2 rounded-lg bg-muted/30">
                  <div className="w-2 h-2 rounded-full bg-yellow-500 mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">{r.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(r.remind_at), "MMM d, h:mm a")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No upcoming reminders</p>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default HomePage;
