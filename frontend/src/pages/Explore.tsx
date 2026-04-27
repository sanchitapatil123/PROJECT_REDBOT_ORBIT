import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, UserCheck, UserCog, GraduationCap, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

const modes = [
  { id: "junior", label: "Junior Employee", icon: UserCheck, desc: "Access tasks, courses, and track your learning progress." },
  { id: "senior", label: "Senior Employee", icon: UserCog, desc: "Advanced tasks, mentoring tools, and detailed analytics." },
  { id: "intern", label: "Intern", icon: GraduationCap, desc: "Onboarding courses, assigned tasks, and skill building." },
  { id: "admin", label: "Admin", icon: ShieldCheck, desc: "Manage users, assign tasks & courses, view all analytics." },
];

const Explore = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-dark relative overflow-hidden flex flex-col items-center justify-center">
      <div className="absolute inset-0 bg-gradient-radial-red" />

      <div className="relative z-10 w-full max-w-4xl px-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="mb-8">
          <Button variant="ghost" onClick={() => navigate("/")} className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-display font-bold mb-3">
            <span className="text-gradient-red">Upskill</span> — Choose Your Mode
          </h1>
          <p className="text-muted-foreground">Select your role to continue</p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {modes.map((mode, i) => (
            <motion.button
              key={mode.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1, type: "spring", stiffness: 200 }}
              whileHover={{ scale: 1.03, y: -4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate(`/login?role=${mode.id}`)}
              className="bg-white rounded-xl p-8 text-left group cursor-pointer hover:glow-red transition-shadow duration-300 border border-border/50 hover:border-primary/40"
            >
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-primary/20 transition-colors">
                <mode.icon className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-display text-xl font-semibold mb-2 text-foreground group-hover:text-primary transition-colors">
                {mode.label}
              </h3>
              <p className="text-muted-foreground text-sm">{mode.desc}</p>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Explore;
