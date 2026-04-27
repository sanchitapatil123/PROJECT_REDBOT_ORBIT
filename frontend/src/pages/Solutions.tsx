import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Car, Truck, Bike, CircleDot, Cog, BatteryCharging, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

const solutions = [
  {
    id: "passenger",
    icon: Car,
    title: "Passenger Vehicle Solutions",
    subtitle: "Quality inspection for high-volume car production",
    points: ["Assembly line inspection", "Paint and surface defect detection", "Component alignment verification", "Final quality validation"],
  },
  {
    id: "commercial",
    icon: Truck,
    title: "Commercial Vehicle Automation",
    subtitle: "Inspection systems for heavy-duty production environments",
    points: ["Chassis inspection", "Weld quality monitoring", "Large-part defect detection", "Durability validation"],
  },
  {
    id: "motorbike",
    icon: Bike,
    title: "Two-Wheeler Manufacturing Inspection",
    subtitle: "Precision automation for high-speed production lines",
    points: ["Engine part inspection", "Frame alignment detection", "Assembly verification", "Safety component checks"],
  },
  {
    id: "tire",
    icon: CircleDot,
    title: "Tire Production Vision Systems",
    subtitle: "Automated inspection for tire safety and performance",
    points: ["Surface crack detection", "Tread pattern inspection", "Dimensional verification", "Defect classification"],
  },
  {
    id: "component",
    icon: Cog,
    title: "Automotive Component Inspection",
    subtitle: "AI-driven quality assurance for parts and assemblies",
    points: ["Machining inspection", "Part defect detection", "OCR and labeling verification", "Precision measurement"],
  },
  {
    id: "battery",
    icon: BatteryCharging,
    title: "Battery Manufacturing Solutions",
    subtitle: "Safety-focused inspection for EV and industrial batteries",
    points: ["Cell structure inspection", "Leakage detection", "Assembly verification", "Thermal safety monitoring"],
  },
];

const Solutions = () => {
  const navigate = useNavigate();
  const [expandedId, setExpandedId] = useState<string | null>(null);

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
            Solutions for <span className="text-gradient-red">Auto Mobility</span> Sub-Sectors
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mb-12">
            AI-powered vision inspection and automation solutions tailored for every segment of the automotive manufacturing ecosystem.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {solutions.map((sol, i) => (
            <motion.div
              key={sol.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1, duration: 0.5 }}
              className="bg-white rounded-xl p-6 hover:glow-red-sm transition-all duration-300 group cursor-pointer"
              onClick={() => setExpandedId(expandedId === sol.id ? null : sol.id)}
            >
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-primary/20 transition-colors">
                <sol.icon className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-display text-lg font-semibold mb-1 text-foreground group-hover:text-primary transition-colors">
                {sol.title}
              </h3>
              <p className="text-muted-foreground text-sm mb-4">{sol.subtitle}</p>

              <div className="flex items-center gap-1 text-xs text-primary/70 mb-3">
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${expandedId === sol.id ? "rotate-180" : ""}`} />
                <span>{expandedId === sol.id ? "Hide details" : "View details"}</span>
              </div>

              {expandedId === sol.id && (
                <motion.ul
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="space-y-2 border-t border-border/50 pt-3"
                >
                  {sol.points.map((point) => (
                    <li key={point} className="text-sm text-muted-foreground flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                      {point}
                    </li>
                  ))}
                </motion.ul>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Solutions;
