import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Bot, Compass, Info, CalendarDays, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-dark">
      {/* Radial glow background */}
      <div className="absolute inset-0 bg-gradient-radial-red" />
      
      {/* Animated grid lines */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: `linear-gradient(hsl(var(--primary)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)`,
        backgroundSize: '60px 60px'
      }} />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-10 text-center px-6"
      >
        {/* Logo placeholder */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="mx-auto mb-8 w-24 h-24 rounded-2xl glass glow-red flex items-center justify-center"
        >
          <Bot className="w-12 h-12 text-primary" />
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="text-5xl md:text-7xl font-display font-bold tracking-wider mb-4"
        >
          <span className="text-gradient-red">RedBot</span>{" "}
          <span className="text-foreground">Orbit</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="text-muted-foreground text-lg md:text-xl max-w-md mx-auto mb-12"
        >
          Enterprise Vision Intelligence Platform
        </motion.p>

        {/* Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="flex flex-wrap gap-4 justify-center"
        >
          <Button
            size="lg"
            onClick={() => navigate("/explore")}
            className="glow-red text-lg px-8 py-6 font-display tracking-wide"
          >
            <Compass className="w-5 h-5 mr-2" />
            Explore
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => navigate("/about")}
            className="text-lg px-8 py-6 font-display tracking-wide border-primary/30 hover:border-primary/60 hover:bg-primary/5"
          >
            <Info className="w-5 h-5 mr-2" />
            About
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => navigate("/events")}
            className="text-lg px-8 py-6 font-display tracking-wide border-primary/30 hover:border-primary/60 hover:bg-primary/5"
          >
            <CalendarDays className="w-5 h-5 mr-2" />
            Events
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => navigate("/solutions")}
            className="text-lg px-8 py-6 font-display tracking-wide border-primary/30 hover:border-primary/60 hover:bg-primary/5"
          >
            <Layers className="w-5 h-5 mr-2" />
            Solutions
          </Button>
        </motion.div>
      </motion.div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </div>
  );
};

export default Landing;
