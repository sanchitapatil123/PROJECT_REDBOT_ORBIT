import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, GraduationCap, Info, Calendar, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import redBotLogo from "@/assets/redbot-logo.webp";

import PublicHeader from "@/components/PublicHeader";

const Welcome = () => {
  const navigate = useNavigate();
  const [showOptions, setShowOptions] = useState(false);

  const navItems = [
    { label: "Upskill", path: "/upskill-hub", icon: GraduationCap, desc: "Level up your skills" },
    { label: "About", path: "/about-hub", icon: Info, desc: "Learn about RedBot" },
    { label: "Events", path: "/events-hub", icon: Calendar, desc: "Upcoming sessions" },
    { label: "Movements", path: "/movements-hub", icon: Users, desc: "Community activity" },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-black selection:bg-red-500/30"
    >
      {/* Remove PublicHeader or call it with hideNav if you want it completely gone */}
      {/* <PublicHeader hideNav={true} /> */}

      {/* Background Video */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-black/20 z-10" />
        <video 
          autoPlay 
          muted 
          loop 
          playsInline
          className="w-full h-full object-cover opacity-90"
        >
          <source src="https://v1.pinimg.com/videos/mc/720p/47/45/ed/4745ed0eec38a43cea86f373a08d179e.mp4" type="video/mp4" />
        </video>
      </div>

      <AnimatePresence mode="wait">
        {!showOptions ? (
          <motion.div 
            key="welcome"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05, filter: "blur(10px)" }}
            className="relative z-20 flex flex-col items-center gap-12 max-w-4xl px-6 text-center"
          >
            {/* Logo Section */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center gap-6"
            >
              <div className="w-32 h-32 rounded-3xl bg-white/5  border border-white/10 p-5 shadow-2xl relative group">
                <div className="absolute inset-0 bg-red-600/20 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity rounded-full" />
                <img src={redBotLogo} alt="RedBot" className="w-full h-full object-contain relative z-10" />
              </div>
              
              <div className="space-y-1">
                <h1 className="text-5xl md:text-7xl font-black tracking-[0.1em] uppercase ">
                  <span className="text-red-600">RED</span><span className="text-white">BOT</span>
                  <span className="mx-4 inline-block opacity-0 w-4" />
                  <span className="text-white">ORBIT</span>
                </h1>
                <p className="text-[10px] md:text-xs font-bold text-red-500/80 tracking-[0.4em] uppercase">
                  Creating a World of Intelligent Manufacturing
                </p>
              </div>
            </motion.div>

            {/* Action Button */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              <Button
                size="lg"
                onClick={() => setShowOptions(true)}
                className="h-14 px-10 bg-red-600 hover:bg-red-700 text-white rounded-xl text-lg font-black tracking-widest uppercase shadow-[0_0_30px_rgba(220,38,38,0.3)] group transition-all"
              >
                INITIATE MISSION
                <ArrowRight className="ml-3 group-hover:translate-x-2 transition-transform w-5 h-5" />
              </Button>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="options"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative z-20 flex flex-col items-center gap-12 w-full max-w-6xl px-6"
          >
            <div className="text-center space-y-2">
              <h2 className="text-3xl md:text-5xl font-black text-white tracking-tighter uppercase">
                TACTICAL <span className="text-red-600">UNITS</span>
              </h2>
              <p className="text-white/30 uppercase tracking-[0.3em] font-bold text-[10px]">Select orbital module to proceed</p>
            </div>

            <div className="flex flex-row flex-wrap justify-center gap-12 w-full">
              {navItems.map((item, idx) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  whileHover={{ scale: 1.1, translateY: -10 }}
                  onClick={() => navigate(item.path)}
                  className="group relative flex flex-col items-center justify-center gap-4 p-6 w-48 h-48 rounded-[2.5rem] bg-white/[0.03] border border-red-600/20 hover:border-white hover:bg-white/[0.06] transition-all cursor-pointer backdrop-blur-3xl hover:shadow-[0_0_40px_rgba(255,255,255,0.15)]"
                >
                  <div className="absolute inset-0 bg-red-600/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-[2.5rem]" />
                  
                  <div className="w-12 h-12 rounded-xl bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-500 group-hover:bg-red-600 group-hover:text-white transition-all duration-500">
                    <item.icon size={22} />
                  </div>

                  <div className="text-center space-y-1 relative z-10">
                    <h3 className="text-lg font-black text-white uppercase tracking-tight group-hover:text-red-500 transition-colors">
                      {item.label}
                    </h3>
                    <p className="text-white/20 text-[9px] font-bold leading-relaxed uppercase tracking-widest group-hover:text-white/50 transition-colors">
                      Initialize
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Horizontal Sub-Navigation at Bottom */}
            <div className="flex items-center gap-6 pt-4 border-t border-white/5">
              <button
                onClick={() => setShowOptions(false)}
                className="text-white/20 hover:text-white uppercase tracking-[0.2em] font-bold text-[9px] transition-colors"
              >
                Back
              </button>
              <div className="w-[1px] h-3 bg-white/10" />
              <button
                onClick={() => navigate("/onboarding")}
                className="text-red-600 hover:text-red-500 uppercase tracking-[0.2em] font-bold text-[9px] transition-colors"
              >
                Login Portal
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Branding */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.3 }}
        transition={{ delay: 0.6 }}
        className="absolute bottom-12 text-[10px] font-black tracking-[1em] text-white uppercase"
      >
        RB-S8.ORBIT-SYSTEMS
      </motion.div>

      {/* Decorative Gradients */}
      <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-black to-transparent pointer-events-none" />
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-black to-transparent pointer-events-none" />
    </motion.div>
  );
};

export default Welcome;
