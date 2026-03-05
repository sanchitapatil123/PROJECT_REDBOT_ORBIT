import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Target, Eye, Zap, Shield, Users, BarChart3, Building2, Award, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";

const aboutText = `Machine Vision is the ability of the computer to see, process and take decisions based on an image that it receives. Here we, the RedBot Innovations with the art of computer vision, vision sensors, vision software, and robotics make your production system understand the production quality and production errors, thereby lowering manufacturing costs. With the latest state of the art Computer Vision Technology, we try to provide vision solutions that even the human eye can't detect with great accuracy at an affordable price. Our motto is to achieve 100% accuracy in production lines.

At RedBot Innovations, we are highly passionate about delivering high precision quality inspection solutions using computer vision, machine vision, and image processing. RedBot Innovations is headquartered in Bangalore and has a team of specialists who are adept in the latest vision technologies.`;

const companyStats = [
  { label: "HQ", value: "Bangalore" },
  { label: "Founded", value: "2016-17" },
  { label: "Team", value: "30+ Technical & Product Dev" },
  { label: "Customers", value: "42+" },
  { label: "Cameras Installed", value: "200+" },
];

const journeyData = [
  { phase: "Foundation", desc: "Company idea started. First training batch launched." },
  { phase: "Expansion", desc: "Added Machine Vision & Deep Learning courses. Built 5+ real-time AI projects." },
  { phase: "Growth Phase", desc: "Industry partnerships started. Internship programs launched." },
  { phase: "Future Vision", desc: "Global online learning platform. Corporate AI consulting." },
];

const projects = [
  { name: "Exide Battery Plate Inspection", client: "Exide", year: "2018", desc: "High speed AI-based quality inspection for ensuring 100% anode and cathode orientation of batteries. Capable of inspecting 80 units per minute." },
  { name: "Cumi Ceramic Inspection", client: "Cumi", year: "2019", desc: "Vision system for defect detection (scratch, chipoff, flip-flop) on ceramic pieces using deep learning models." },
  { name: "Mahindra Counting Inspection", client: "Mahindra Aerospace", year: "2020", desc: "Vision inspection system for accurate part counting at unprecedented speeds." },
  { name: "Group Pharma OCR", client: "Group Pharma", year: "2021", desc: "Vision inspection for detecting mislabeling errors and identifying labels with poor positioning." },
  { name: "Weld Bead Inspection", client: "Wheel Car Wheels", year: "2022", desc: "System to check weld location and send coordinates to robot for guidance." },
];

const solutions = [
  "Passenger Car Manufacturers", "Component Manufacturers", "Battery Manufacturers",
  "Motorbike Manufacturers", "Commercial Vehicle Manufacturers", "Tire Manufacturers",
];

const services = [
  { title: "Welding Inspection", desc: "Detects defects such as cracks, porosity, and improper fusion to maintain structural integrity." },
  { title: "Sealing Inspection", desc: "Verifies accuracy and consistency of sealants to prevent leaks and product failure." },
  { title: "Precision Inspection", desc: "Checks dimensional accuracy and surface quality after machining processes." },
  { title: "Vision Based Robotic Guidance", desc: "Uses cameras and AI to guide robots for precise positioning and movement." },
  { title: "OCR Inspection", desc: "Verifies printed text, codes, or serial numbers for traceability and compliance." },
  { title: "Paint / Surface Inspection", desc: "Detects scratches, bubbles, or uneven coatings for quality finishing." },
  { title: "Assembling Inspection", desc: "Verifies components are correctly fitted and aligned during assembly." },
];

const achievements = [
  "Winner of Elevate Idea POC Programme Funded by Govt. of Karnataka",
  "Recognised as Innovative Start Up by Ministry of Commerce – GoI",
  "Mobility & Automobile Innovation Lab (MAIL) Award 2021",
  "Maruti Suzuki India selects RedBot under innovation programme",
  "MG Motors Developer Program & Grant 2.0 support",
];

const About = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-dark relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-radial-red" />

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-16">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <Button variant="ghost" onClick={() => navigate("/landing")} className="mb-8 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
        </motion.div>

        {/* About Section */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            About <span className="text-gradient-red">RedBot Innovations</span>
          </h1>
          <p className="text-muted-foreground text-base leading-relaxed max-w-3xl mb-8 whitespace-pre-line">
            {aboutText}
          </p>
        </motion.div>

        {/* Company Stats */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-16">
          {companyStats.map((s) => (
            <div key={s.label} className="glass rounded-xl p-4 text-center">
              <p className="text-primary font-bold text-lg">{s.value}</p>
              <p className="text-muted-foreground text-xs mt-1">{s.label}</p>
            </div>
          ))}
        </motion.div>

        {/* Vision / Mission / Values */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <div className="glass rounded-xl p-6">
            <Eye className="w-6 h-6 text-primary mb-3" />
            <h3 className="font-bold text-foreground mb-2">Our Vision</h3>
            <p className="text-muted-foreground text-sm">To provide most innovative, smart, vision based solutions for manufacturing, supply chain & business operations.</p>
          </div>
          <div className="glass rounded-xl p-6">
            <Target className="w-6 h-6 text-primary mb-3" />
            <h3 className="font-bold text-foreground mb-2">Our Mission</h3>
            <p className="text-muted-foreground text-sm">Digital Innovation: Made in India for the World.</p>
          </div>
          <div className="glass rounded-xl p-6">
            <Shield className="w-6 h-6 text-primary mb-3" />
            <h3 className="font-bold text-foreground mb-2">Our Values</h3>
            <p className="text-muted-foreground text-sm">Trust & Focus on Customer Delight.</p>
          </div>
        </motion.div>

        {/* Journey */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mb-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 text-foreground">
            Our <span className="text-gradient-red">Journey</span>
          </h2>
          <div className="relative">
            <div className="absolute left-6 top-0 bottom-0 w-px bg-primary/30" />
            <div className="space-y-6">
              {journeyData.map((item, i) => (
                <motion.div
                  key={item.phase}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.1 }}
                  className="relative pl-16"
                >
                  <div className="absolute left-0 top-0 w-12 h-12 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center glow-red-sm">
                    <Building2 className="w-5 h-5 text-primary" />
                  </div>
                  <div className="glass rounded-xl p-5">
                    <h3 className="font-semibold text-foreground text-lg">{item.phase}</h3>
                    <p className="text-muted-foreground text-sm mt-1">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Projects */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mb-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 text-foreground">
            Key <span className="text-gradient-red">Projects</span>
          </h2>
          <div className="space-y-4">
            {projects.map((p, i) => (
              <motion.div key={p.name} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.05 }} className="glass rounded-xl p-5">
                <div className="flex items-center gap-3 mb-2">
                  <span className="px-2 py-1 rounded-full bg-primary/20 text-primary text-xs font-semibold">{p.year}</span>
                  <h3 className="font-semibold text-foreground">{p.name}</h3>
                  <span className="text-muted-foreground text-xs">— {p.client}</span>
                </div>
                <p className="text-muted-foreground text-sm">{p.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Services */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="mb-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 text-foreground">
            Our <span className="text-gradient-red">Services</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((s) => (
              <div key={s.title} className="glass rounded-xl p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Wrench className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold text-foreground">{s.title}</h3>
                </div>
                <p className="text-muted-foreground text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Solutions */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="mb-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-6 text-foreground">
            Industry <span className="text-gradient-red">Solutions</span>
          </h2>
          <div className="flex flex-wrap gap-3">
            {solutions.map((s) => (
              <span key={s} className="glass rounded-full px-4 py-2 text-sm text-foreground border border-primary/20">
                {s}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Achievements */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="mb-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-6 text-foreground">
            <span className="text-gradient-red">Achievements</span>
          </h2>
          <div className="space-y-3">
            {achievements.map((a) => (
              <div key={a} className="flex items-start gap-3">
                <Award className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <p className="text-muted-foreground text-sm">{a}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Contact */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="glass rounded-xl p-6">
          <h3 className="font-bold text-foreground mb-2">RedBot Innovations Pvt Ltd</h3>
          <p className="text-muted-foreground text-sm">CEO: Sharanappa Halapet | Managing Director: Manjula Patil</p>
          <p className="text-muted-foreground text-sm mt-1">63/3, 1st floor, Arham towers, Ak Colony, off Krishna Rajendra Road, 7th Block, Jayanagar, Bengaluru, Karnataka 560070</p>
        </motion.div>
      </div>
    </div>
  );
};

export default About;
