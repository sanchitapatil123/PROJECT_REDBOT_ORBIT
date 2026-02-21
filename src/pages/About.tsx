import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Target, Eye, Zap, Shield, Users, BarChart3, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const journeyData = [
  { year: "2017", title: "Entry into Automotive Inspection", companies: "Exide Industries", desc: "Started vision-based inspection deployments in battery and component manufacturing. Focus: pilot projects, manual inspection replacement, production testing." },
  { year: "2018", title: "Component Manufacturing Expansion", companies: "Brakes India", desc: "Worked with automotive component companies. Focus: surface inspection, dimensional accuracy, defect detection." },
  { year: "2019", title: "Precision & Aerospace Integration", companies: "Mahindra Aerospace, Amaron", desc: "Entered high-precision industries. Focus: material verification, assembly validation, quality automation." },
  { year: "2020", title: "OEM Production Line Deployments", companies: "Maruti Suzuki, TVS Motor", desc: "Collaborated with OEM manufacturers. Focus: assembly inspection, robotic guidance, automated quality checks." },
  { year: "2021", title: "Large-Scale Automotive Manufacturing", companies: "MG Motor, Kia", desc: "Integrated solutions in global automotive production. Focus: AI-driven inspection, production analytics, real-time defect monitoring." },
  { year: "2022", title: "Global Supplier Ecosystem", companies: "Bosch, Molex, Fiat", desc: "Expanded into supplier and electronics manufacturing networks. Focus: high-speed inspection, electronics validation, automation sync." },
  { year: "2023", title: "Enterprise OEM Deployment", companies: "Toyota, Hero MotoCorp", desc: "Large production deployments across OEM ecosystems. Focus: multi-camera systems, predictive quality monitoring, full-line integration." },
  { year: "2024", title: "Multi-Industry Expansion", companies: "Tata Group, AGI Greenpac, JK Fenner, Gland Pharma", desc: "Extended beyond automotive into broader industrial sectors. Focus: smart manufacturing automation, supply-chain inspection, AI quality systems." },
];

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
            About <span className="text-gradient-red">RedBot Orbit</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mb-6">
            RedBot Innovations is an enterprise-level AI vision intelligence company specializing in automated inspection, quality systems, and smart manufacturing solutions across automotive and industrial sectors.
          </p>
        </motion.div>

        {/* Journey Timeline */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="mb-20">
          <h2 className="font-display text-2xl md:text-3xl font-bold mb-8 text-foreground">
            Our <span className="text-gradient-red">Journey</span>
          </h2>
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-6 top-0 bottom-0 w-px bg-primary/30" />

            <div className="space-y-8">
              {journeyData.map((item, i) => (
                <motion.div
                  key={item.year}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.1, duration: 0.5 }}
                  className="relative pl-16"
                >
                  {/* Year circle */}
                  <div className="absolute left-0 top-0 w-12 h-12 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center glow-red-sm">
                    <span className="font-display text-xs font-bold text-primary">{item.year}</span>
                  </div>

                  <div className="glass rounded-xl p-5 hover:glow-red-sm transition-shadow duration-300 group">
                    <div className="flex items-start gap-3 mb-2">
                      <Building2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                      <div>
                        <h3 className="font-display text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-primary/80 text-sm font-medium">{item.companies}</p>
                      </div>
                    </div>
                    <p className="text-muted-foreground text-sm ml-8">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Features Grid */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.6 }}>
          <h2 className="font-display text-2xl md:text-3xl font-bold mb-8 text-foreground">
            Platform <span className="text-gradient-red">Features</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 + i * 0.1, duration: 0.5 }}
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
