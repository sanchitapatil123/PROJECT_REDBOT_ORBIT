import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import redBotLogo from "@/assets/redbot-logo.webp";

const Welcome = () => {
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="min-h-screen bg-gradient-dark relative overflow-hidden flex items-center justify-center"
    >
      <div className="absolute inset-0 bg-gradient-radial-red" />

      {/* Animated rings */}
      {[1, 2, 3].map((i) => (
        <motion.div
          key={i}
          animate={{ scale: [1, 1.3, 1], opacity: [0.02, 0.06, 0.02] }}
          transition={{ duration: 4 + i, repeat: Infinity, delay: i * 0.8 }}
          className="absolute rounded-full border border-primary/10"
          style={{
            width: `${300 + i * 200}px`, height: `${300 + i * 200}px`,
            top: "50%", left: "50%", transform: "translate(-50%, -50%)",
          }}
        />
      ))}

      {/* Floating particles */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full bg-primary/20"
          animate={{
            y: [0, -40, 0], x: [0, 15 * (i % 2 === 0 ? 1 : -1), 0], opacity: [0.1, 0.5, 0.1],
          }}
          transition={{ duration: 3 + i * 0.5, repeat: Infinity, delay: i * 0.3 }}
          style={{ top: `${15 + i * 10}%`, left: `${8 + i * 12}%` }}
        />
      ))}

      <div className="relative z-10 w-full max-w-2xl px-6 text-center flex flex-col items-center">
        {/* Logo with glow */}
        <motion.div
          initial={{ opacity: 0, scale: 0.3, rotate: -20 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 1, type: "spring", stiffness: 120 }}
          className="relative mb-6"
        >
          <div className="absolute inset-[-20px] rounded-full bg-primary/25 blur-3xl animate-pulse-glow" />
          <img
            src={redBotLogo}
            alt="RedBot Logo"
            className="w-36 h-36 md:w-44 md:h-44 object-contain relative z-10 drop-shadow-[0_0_40px_hsl(0_72%_51%/0.5)]"
          />
        </motion.div>

        {/* Orbit subtitle */}
        <motion.h3
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-xl font-bold mb-8"
        >
          <span className="text-primary">RedBot</span>{" "}
          <span className="text-foreground">Orbit</span>
        </motion.h3>

        {/* Welcome Text */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="text-4xl md:text-6xl font-bold text-foreground leading-tight mb-4"
        >
          Welcome to{" "}
          <span className="text-gradient-red">RedBot Innovations</span>
        </motion.h1>

        {/* Quote */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="flex items-center gap-2 mb-10 max-w-lg"
        >
          <Sparkles className="w-5 h-5 text-primary flex-shrink-0" />
          <p className="text-muted-foreground text-lg italic">
            Empowering industries with AI-powered vision intelligence — where innovation meets precision.
          </p>
        </motion.div>

        {/* Explore Button */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.1, type: "spring", stiffness: 200 }}
        >
          <Button
            size="lg"
            onClick={() => navigate("/landing")}
            className="glow-red text-lg px-12 py-7 tracking-wide animate-pulse-glow btn-glow group"
          >
            Explore
            <motion.span
              animate={{ x: [0, 5, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <ArrowRight className="w-5 h-5 ml-2" />
            </motion.span>
          </Button>
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-background to-transparent" />
    </motion.div>
  );
};

export default Welcome;
