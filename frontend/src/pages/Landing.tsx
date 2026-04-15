import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Compass, Info, CalendarDays, Camera, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import redBotLogo from "@/assets/redbot-logo.webp";

const Landing = () => {
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-dark"
    >
      <div className="absolute inset-0 bg-gradient-radial-red" />

      {/* Grid overlay */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: `linear-gradient(hsl(var(--primary)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)`,
        backgroundSize: '60px 60px'
      }} />

      {/* Floating particles */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full bg-primary/20"
          animate={{ y: [0, -30, 0], x: [0, 10 * (i % 2 === 0 ? 1 : -1), 0], opacity: [0.2, 0.5, 0.2] }}
          transition={{ duration: 3 + i, repeat: Infinity, delay: i * 0.5 }}
          style={{ top: `${20 + i * 15}%`, left: `${10 + i * 18}%` }}
        />
      ))}

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 text-center px-6"
      >
        {/* Logo */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="mx-auto mb-4 w-44 h-44 rounded-2xl flex items-center justify-center relative"
        >
          <div className="absolute inset-0 rounded-2xl bg-primary/30 blur-2xl animate-pulse-glow" />
          <div className="absolute inset-[-12px] rounded-3xl bg-primary/15 blur-3xl" />
          <img src={redBotLogo} alt="RedBot Logo" className="w-40 h-40 object-contain relative z-10 drop-shadow-[0_0_30px_hsl(0_72%_51%/0.5)]" />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="text-2xl md:text-3xl font-bold mb-2"
        >
          <span className="text-primary">RedBot</span>{" "}
          <span className="text-foreground">Orbit</span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-muted-foreground text-lg md:text-xl max-w-md mx-auto mb-12"
        >
          Enterprise Vision Intelligence Platform
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="flex flex-wrap gap-4 justify-center"
        >
          {[
            { label: "Upskill", icon: Compass, path: "/onboarding", primary: true },
            { label: "About", icon: Info, path: "/about" },
            { label: "Events", icon: CalendarDays, path: "/events" },
            { label: "Movements", icon: Camera, path: "/movements" },
          ].map((btn, i) => (
            <motion.div
              key={btn.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 + i * 0.1 }}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
            >
              <Button
                size="lg"
                variant={btn.primary ? "default" : "outline"}
                onClick={() => navigate(btn.path)}
                className={`text-lg px-8 py-6 tracking-wide btn-glow ${btn.primary ? "glow-red animate-pulse-glow" : "border-primary/30 hover:border-primary/60 hover:bg-primary/5 hover:shadow-[0_0_15px_hsl(0_72%_51%/0.15)]"}`}
              >
                <btn.icon className="w-5 h-5 mr-2" />
                {btn.label}
                {btn.primary && <ArrowRight className="w-4 h-4 ml-1" />}
              </Button>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>

      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </motion.div>
  );
};

export default Landing;
