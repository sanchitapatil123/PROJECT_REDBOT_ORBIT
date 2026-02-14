import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { ListChecks, BookOpen, Clock, FolderKanban, Sparkles } from "lucide-react";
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
  const { profile, user } = useAuth();
  const [stats, setStats] = useState({ tasks: 0, courseProgress: 0, learningTime: 0, projects: 0 });
  const [quote] = useState(quotes[Math.floor(Math.random() * quotes.length)]);

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      const [{ count: taskCount }, { data: progress }, { count: projectCount }] = await Promise.all([
        supabase.from("tasks").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "completed"),
        supabase.from("course_progress").select("progress, time_spent_minutes").eq("user_id", user.id),
        supabase.from("projects").select("*", { count: "exact", head: true }).eq("user_id", user.id),
      ]);
      const avgProgress = progress?.length ? Math.round(progress.reduce((a, b) => a + (b as any).progress, 0) / progress.length) : 0;
      const totalTime = progress?.reduce((a, b) => a + ((b as any).time_spent_minutes || 0), 0) || 0;
      setStats({ tasks: taskCount || 0, courseProgress: avgProgress, learningTime: totalTime, projects: projectCount || 0 });
    };
    fetchStats();
  }, [user]);

  const cards = [
    { label: "Tasks Completed", value: stats.tasks, icon: ListChecks, color: "text-primary" },
    { label: "Course Progress", value: `${stats.courseProgress}%`, icon: BookOpen, color: "text-red-light" },
    { label: "Learning Time", value: `${Math.round(stats.learningTime / 60)}h`, icon: Clock, color: "text-primary" },
    { label: "Projects Submitted", value: stats.projects, icon: FolderKanban, color: "text-red-light" },
  ];

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <h2 className="font-display text-3xl font-bold text-foreground">
          Welcome back, <span className="text-gradient-red">{profile?.full_name || "User"}</span>
        </h2>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Sparkles className="w-4 h-4 text-primary" />
          <p className="italic text-sm">{quote}</p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 * i }}
            className="glass rounded-xl p-6 hover:glow-red-sm transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <card.icon className={`w-6 h-6 ${card.color}`} />
            </div>
            <p className="font-display text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-sm text-muted-foreground mt-1">{card.label}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default HomePage;
