import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { User, Mail, Shield, Building } from "lucide-react";

const ProfilePage = () => {
  const { user, role, profile } = useAuth();

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Profile</motion.h2>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-8 max-w-lg space-y-6">
        <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto">
          <span className="font-display text-2xl font-bold text-primary">{profile?.full_name?.charAt(0) || "U"}</span>
        </div>
        <div className="space-y-4">
          <div className="flex items-center gap-3"><User className="w-5 h-5 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">Name</p><p className="text-foreground font-medium">{profile?.full_name || "—"}</p></div></div>
          <div className="flex items-center gap-3"><Mail className="w-5 h-5 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">Email</p><p className="text-foreground font-medium">{user?.email || "—"}</p></div></div>
          <div className="flex items-center gap-3"><Shield className="w-5 h-5 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">Role</p><p className="text-foreground font-medium capitalize">{role || "—"}</p></div></div>
          <div className="flex items-center gap-3"><Building className="w-5 h-5 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">Department</p><p className="text-foreground font-medium">{profile?.department || "Not assigned"}</p></div></div>
        </div>
      </motion.div>
    </div>
  );
};

export default ProfilePage;
