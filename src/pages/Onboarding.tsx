import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, User, Calendar, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import redBotLogo from "@/assets/redbotlogoo.jpg";

const roles = [
  { id: "intern", label: "Intern", desc: "Onboarding, courses & skill building" },
  { id: "junior", label: "Junior Employee", desc: "Tasks, courses & learning progress" },
  { id: "senior", label: "Senior Employee", desc: "Advanced tasks & mentoring tools" },
  { id: "admin", label: "Admin", desc: "Manage users, tasks & analytics" },
];

const Onboarding = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [selectedRole, setSelectedRole] = useState("");

  const handleRoleSelect = (roleId: string) => {
    setSelectedRole(roleId);
    // Store onboarding data in sessionStorage for display
    sessionStorage.setItem("onboarding_name", name);
    sessionStorage.setItem("onboarding_age", age);
    navigate(`/login?role=${roleId}`);
  };

  const slideVariants = {
    enter: { opacity: 0, x: 60 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -60 },
  };

  return (
    <div className="min-h-screen bg-gradient-dark relative overflow-hidden flex items-center justify-center">
      <div className="absolute inset-0 bg-gradient-radial-red" />

      <div className="relative z-10 w-full max-w-lg px-6">
        <div className="text-center mb-8">
          <motion.img
            src={redBotLogo}
            alt="RedBot"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-16 h-16 mx-auto mb-4 object-contain"
          />
          <div className="flex justify-center gap-2 mb-2">
            {[0, 1, 2].map((s) => (
              <div
                key={s}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  s === step ? "w-8 bg-primary" : s < step ? "w-8 bg-primary/40" : "w-8 bg-border"
                }`}
              />
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step0"
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.4 }}
              className="glass rounded-2xl p-8 glow-red-sm"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                  <User className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">Hey! 👋</h2>
                  <p className="text-muted-foreground text-sm">What's your name?</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-foreground">Your Name</Label>
                  <Input
                    id="name"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-secondary/50 border-border/60 focus:border-primary"
                    autoFocus
                  />
                </div>
                <Button
                  className="w-full glow-red"
                  size="lg"
                  disabled={!name.trim()}
                  onClick={() => setStep(1)}
                >
                  Continue <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step1"
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.4 }}
              className="glass rounded-2xl p-8 glow-red-sm"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    Nice, <span className="text-primary">{name}</span>! 🎉
                  </h2>
                  <p className="text-muted-foreground text-sm">What's your age?</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="age" className="text-foreground">Your Age</Label>
                  <Input
                    id="age"
                    type="number"
                    placeholder="Enter your age"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="bg-secondary/50 border-border/60 focus:border-primary"
                    min={16}
                    max={99}
                    autoFocus
                  />
                </div>
                <Button
                  className="w-full glow-red"
                  size="lg"
                  disabled={!age || parseInt(age) < 16}
                  onClick={() => setStep(2)}
                >
                  Continue <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.4 }}
              className="glass rounded-2xl p-8 glow-red-sm"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Briefcase className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    Almost there, <span className="text-primary">{name}</span>!
                  </h2>
                  <p className="text-muted-foreground text-sm">You are working as?</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {roles.map((role) => (
                  <motion.button
                    key={role.id}
                    whileHover={{ scale: 1.03, y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleRoleSelect(role.id)}
                    className="glass rounded-xl p-5 text-left group cursor-pointer hover:glow-red-sm transition-shadow duration-300 border border-border/50 hover:border-primary/40"
                  >
                    <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors mb-1">
                      {role.label}
                    </h3>
                    <p className="text-muted-foreground text-xs">{role.desc}</p>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Onboarding;
