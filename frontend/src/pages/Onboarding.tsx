import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, User, Calendar, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import redBotLogo from "@/assets/redbot-logo.webp";

const roles = [
  { id: "intern", label: "Intern", desc: "Onboarding, courses & skill building" },
  { id: "junior", label: "Junior Employee", desc: "Tasks, courses & learning progress" },
  { id: "senior", label: "Senior Employee", desc: "Advanced tasks & mentoring tools" },
  { id: "team_leader", label: "Team Leader", desc: "Lead teams, projects & roadmaps" },
  { id: "admin", label: "Admin", desc: "Manage users, tasks & analytics" },
];

const Onboarding = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");

  const handleRoleSelect = (roleId: string) => {
    sessionStorage.setItem("onboarding_name", name);
    sessionStorage.setItem("onboarding_age", age);
    navigate(`/login?role=${roleId}`);
  };

  const pageVariants = {
    enter: { opacity: 0, x: 80, scale: 0.95 },
    center: { opacity: 1, x: 0, scale: 1 },
    exit: { opacity: 0, x: -80, scale: 0.95 },
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-gradient-dark relative overflow-hidden flex items-center justify-center"
    >
      <div className="absolute inset-0 bg-gradient-radial-red" />

      <div className="relative z-10 w-full max-w-lg px-6">
        <div className="text-center mb-8">
          <motion.img
            src={redBotLogo}
            alt="RedBot"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-16 h-16 mx-auto mb-2 object-contain"
          />
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm font-bold mb-4">
            <span className="text-primary">RedBot</span> <span className="text-foreground">Orbit</span>
          </motion.p>
          <div className="flex justify-center gap-2 mb-2">
            {[0, 1, 2].map((s) => (
              <motion.div
                key={s}
                animate={{ width: s === step ? 32 : 32, backgroundColor: s === step ? "hsl(0 72% 51%)" : s < step ? "hsl(0 72% 51% / 0.4)" : "hsl(0 10% 90%)" }}
                className="h-1.5 rounded-full"
              />
            ))}
          </div>
        </div>

        <div className="glass rounded-2xl p-8 glow-red-sm">
          <div className="flex items-center gap-3 mb-6">
            <motion.div whileHover={{ rotate: 10 }} className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-primary" />
            </motion.div>
            <div>
              <h2 className="text-xl font-bold text-foreground">Select Your Panel</h2>
              <p className="text-muted-foreground text-sm">Choose your operational module to proceed.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {roles.map((role, i) => (
              <motion.button
                key={role.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ scale: 1.05, y: -4 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleRoleSelect(role.id)}
                className={cn(
                  "glass rounded-xl p-4 text-left group cursor-pointer hover:glow-red-sm transition-shadow duration-300 border border-border/50 hover:border-primary/40",
                  role.id === 'admin' ? 'sm:col-span-2 lg:col-span-1' : ''
                )}
              >
                <h3 className="font-bold text-foreground group-hover:text-primary transition-colors mb-1 text-sm">{role.label}</h3>
                <p className="text-muted-foreground text-[10px] leading-tight">{role.desc}</p>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Onboarding;
