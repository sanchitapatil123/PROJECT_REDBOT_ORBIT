import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { User, Mail, Shield, Building, Calendar, Activity } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const ProfilePage = () => {
  const { user, role, profile } = useAuth();
  const [stats, setStats] = useState({ tasks: 0, courses: 0, tickets: 0, joinDate: "" });

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const [{ count: taskCount }, { count: courseCount }, { count: ticketCount }] = await Promise.all([
        supabase.from("tasks").select("*", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("course_progress").select("*", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("tickets").select("*", { count: "exact", head: true }).eq("user_id", user.id),
      ]);
      setStats({
        tasks: taskCount || 0,
        courses: courseCount || 0,
        tickets: ticketCount || 0,
        joinDate: user.created_at ? new Date(user.created_at).toLocaleDateString() : "—",
      });
    };
    fetch();
  }, [user]);

  const infoItems = [
    { icon: User, label: "Name", value: profile?.full_name || "—" },
    { icon: Mail, label: "Email", value: user?.email || "—" },
    { icon: Shield, label: "Role", value: role || "—" },
    { icon: Building, label: "Department", value: profile?.department || "Not assigned" },
    { icon: Calendar, label: "Joined", value: stats.joinDate },
  ];

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold text-foreground">Profile</motion.h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-1 glass rounded-xl p-8 text-center chart-shadow">
          <motion.div whileHover={{ scale: 1.1 }} className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4 glow-red-sm">
            <span className="text-3xl font-bold text-primary">{profile?.full_name?.charAt(0) || "U"}</span>
          </motion.div>
          <h3 className="text-lg font-bold text-foreground">{profile?.full_name || "User"}</h3>
          <p className="text-sm text-muted-foreground capitalize">{role}</p>
          {profile?.department && <span className="inline-block mt-2 text-xs px-3 py-1 rounded-full bg-primary/10 text-primary">{profile.department}</span>}
        </motion.div>

        {/* Info */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-2 glass rounded-xl p-6 chart-shadow">
          <h3 className="text-sm font-semibold text-foreground mb-4">Account Information</h3>
          <div className="space-y-4">
            {infoItems.map((item, i) => (
              <motion.div key={item.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.05 }} className="flex items-center gap-3 py-2 border-b border-border/30 last:border-0">
                <item.icon className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="text-foreground font-medium capitalize">{item.value}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Activity Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Tasks", value: stats.tasks },
          { label: "Courses Enrolled", value: stats.courses },
          { label: "Support Tickets", value: stats.tickets },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }} whileHover={{ y: -4 }} className="glass rounded-xl p-5 text-center chart-shadow hover:glow-red-sm transition-all">
            <Activity className="w-5 h-5 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default ProfilePage;
