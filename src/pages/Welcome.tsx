import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import redBotLogo from "@/assets/redbotlogoo.jpg";

const Welcome = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-dark relative overflow-hidden flex items-center justify-center">
      <div className="absolute inset-0 bg-gradient-radial-red" />

      <div className="relative z-10 w-full max-w-2xl px-6 text-left flex flex-col items-start justify-center ml-[10%]">
        <motion.img
          src={redBotLogo}
          alt="RedBot Logo"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, type: "spring" }}
          className="w-28 h-28 object-contain mb-8 drop-shadow-[0_0_30px_hsl(0_72%_51%/0.4)]"
        />

        <motion.h1
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3, duration: 0.7 }}
          className="text-4xl md:text-6xl font-bold text-foreground leading-tight mb-4"
        >
          Welcome to{" "}
          <span className="text-gradient-red">RedBot Innovations</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="text-muted-foreground text-lg md:text-xl mb-10 max-w-lg"
        >
          Empowering industries with AI-powered vision intelligence and smart manufacturing solutions.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.5 }}
        >
          <Button
            size="lg"
            onClick={() => navigate("/landing")}
            className="glow-red text-lg px-10 py-6 tracking-wide"
          >
            Explore <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </div>
  );
};

export default Welcome;
