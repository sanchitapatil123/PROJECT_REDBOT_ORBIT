import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import redBotLogo from "@/assets/redbot-logo.webp";

const Welcome = () => {
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-gradient-dark relative overflow-hidden flex items-center justify-center"
    >
      <div className="absolute inset-0 bg-gradient-radial-red" />
      
      {/* Animated background circles */}
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.03, 0.06, 0.03] }}
        transition={{ duration: 4, repeat: Infinity }}
        className="absolute w-[600px] h-[600px] rounded-full bg-primary/5 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
      />

      <div className="relative z-10 w-full max-w-2xl px-6 text-left flex flex-col items-start justify-center ml-[10%]">
        <motion.img
          src={redBotLogo}
          alt="RedBot Logo"
          initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.8, type: "spring", stiffness: 150 }}
          className="w-32 h-32 object-contain mb-4 drop-shadow-[0_0_30px_hsl(0_72%_51%/0.4)]"
        />

        <motion.h3
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-lg font-bold mb-6"
        >
          <span className="text-primary">RedBot</span>{" "}
          <span className="text-foreground">Orbit</span>
        </motion.h3>

        <motion.h1
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4, duration: 0.7 }}
          className="text-4xl md:text-6xl font-bold text-foreground leading-tight mb-4"
        >
          Welcome to{" "}
          <span className="text-gradient-red">RedBot Innovations</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.7, duration: 0.5 }}
          className="text-muted-foreground text-lg md:text-xl mb-10 max-w-lg"
        >
          Empowering industries with AI-powered vision intelligence and smart manufacturing solutions.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
        >
          <Button
            size="lg"
            onClick={() => navigate("/landing")}
            className="glow-red text-lg px-10 py-6 tracking-wide animate-pulse-glow"
          >
            Explore <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </motion.div>
  );
};

export default Welcome;
