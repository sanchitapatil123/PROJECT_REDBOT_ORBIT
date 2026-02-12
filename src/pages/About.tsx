import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Target, Eye, Zap, Shield, Users, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  { icon: Target, title: "Task Tracking", desc: "Monitor progress, deadlines, and productivity in real-time." },
  { icon: Zap, title: "Skill Development", desc: "Video courses, PDF materials, and integrated note-taking." },
  { icon: BarChart3, title: "Analytics", desc: "Real-time dashboards with charts and performance reports." },
  { icon: Users, title: "Role-Based Access", desc: "Tailored experiences for Junior, Senior, Intern, and Admin." },
  { icon: Shield, title: "Secure Platform", desc: "Enterprise-grade security with role-based authentication." },
  { icon: Eye, title: "AI Assistant", desc: "RedBot chatbot for guidance, queries, and skill recommendations." },
];

const About = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-dark relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-radial-red" />

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-16">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <Button variant="ghost" onClick={() => navigate("/")} className="mb-8 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
            About <span className="text-gradient-red">RedBot UpSkill</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mb-6">
            RedBot UpSkill is an enterprise-level internal learning and employee skill development platform designed to empower teams with structured task tracking, course-based learning, AI-powered guidance, and comprehensive analytics.
          </p>
          <p className="text-muted-foreground max-w-2xl mb-16">
            Our mission is to provide organizations with an intelligent platform that tracks employee growth, streamlines task management, and fosters continuous learning — all in one unified experience.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1, duration: 0.5 }}
              className="glass rounded-xl p-6 hover:glow-red-sm transition-shadow duration-300 group"
            >
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <f.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-display text-lg font-semibold mb-2 text-foreground">{f.title}</h3>
              <p className="text-muted-foreground text-sm">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default About;
