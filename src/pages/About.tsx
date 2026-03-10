import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Target, Eye, Shield, Award, Wrench, Factory, Cpu, Camera, Scan, Phone, Mail, MapPin, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import redBotLogo from "@/assets/redbot-logo.webp";

const fadeUp = { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 } };

const expertise = [
  "Machine Vision", "Computer Vision", "Image Processing",
  "Robotics and Machine Guidance", "Industrial Automation", "Customised Inspection Systems",
];

const whyMV = [
  "100% quality control. Guaranteed quality is a decisive buying and pricing point towards your customers.",
  "100% machine utilisation.",
  "Production gets more efficient and economical.",
  "Reduces workload on human resources.",
  "Flexible systems allow for very fast conversion of the production.",
  "Changeover times are minimised.",
  "Your delivery reliability increases. Downtime at your customers is prevented.",
  "Vision based quality systems preferred for export oriented products.",
];

const industrySolutions = [
  {
    title: "Automotive",
    items: ["Assembly Inspection", "Weld Inspection", "3D Measurement", "Pattern Matching", "Surface Defects", "Sorting"],
  },
  {
    title: "Pharmaceuticals",
    items: ["Label Inspection", "Blister Pack Inspection", "Liquid Level Inspection", "Contamination Check", "Optical Character Reading", "Tamper Proof Seal Check"],
  },
  {
    title: "Food Processing",
    items: ["Fruits & Vegetables Grade Inspection", "Seed Quality Inspection", "Assembly Inspection", "Seed Packaging Inspection", "Fruit Sorting based on Quality"],
  },
  {
    title: "Solar & Semiconductor",
    items: ["Micro Crack Inspection", "Crystal Fraction Inspection", "Texture Inspection", "Coating Inspection", "Print Inspection", "String & Lamination Inspection"],
  },
  {
    title: "Beverages",
    items: ["Contamination Check", "Liquid Level Inspection", "Cap & Seal Detection", "Bottle Defect Check", "Label & Print Reading", "Bottle Counting"],
  },
  {
    title: "Electronics",
    items: ["PCB Inspection", "3D Solder Inspection", "Electronic Assembly Inspection", "Wafer & Mask Inspection", "Foam Leak Inspection", "Switch Assembly Inspection"],
  },
  {
    title: "Medical Devices",
    items: ["Lot Code & Labelling Verification", "Seal Integrity Inspection", "Electronic Assembly Inspection", "Wafer & Mask Inspection", "Foam Leak Inspection"],
  },
  {
    title: "Printing & Packaging",
    items: ["Print Overlap Inspection", "Embossing Inspection", "Punch Orientation Inspection", "Uneven Print Inspection", "Color Verification", "Bleeding & Stains Inspection"],
  },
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

const companyStats = [
  { label: "HQ", value: "Bangalore" },
  { label: "Founded", value: "2016-17" },
  { label: "Team", value: "30+" },
  { label: "Customers", value: "42+" },
  { label: "Cameras", value: "200+" },
];

const About = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Hero Section */}
      <div className="relative bg-gradient-dark overflow-hidden">
        <div className="absolute inset-0 bg-gradient-radial-red" />
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.03, 0.07, 0.03] }}
          transition={{ duration: 6, repeat: Infinity }}
          className="absolute w-[800px] h-[800px] rounded-full bg-primary/5 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        />

        <div className="relative z-10 max-w-6xl mx-auto px-6 pt-8 pb-20">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <Button variant="ghost" onClick={() => navigate("/landing")} className="mb-8 text-muted-foreground hover:text-foreground btn-glow">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
            </Button>
          </motion.div>

          <div className="flex flex-col md:flex-row items-center gap-8">
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 150 }}
              className="relative flex-shrink-0"
            >
              <div className="absolute inset-[-16px] rounded-full bg-primary/20 blur-3xl animate-pulse-glow" />
              <img src={redBotLogo} alt="RedBot Logo" className="w-32 h-32 md:w-40 md:h-40 object-contain relative z-10 drop-shadow-[0_0_40px_hsl(0_72%_51%/0.5)]" />
            </motion.div>
            <motion.div {...fadeUp} transition={{ delay: 0.2 }}>
              <h1 className="text-4xl md:text-5xl font-bold mb-2">
                About <span className="text-gradient-red">RedBot Innovations</span>
              </h1>
              <p className="text-lg font-bold">
                <span className="text-primary">RedBot</span> <span className="text-foreground">Orbit</span>
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-16 space-y-20">
        {/* About Text */}
        <motion.section {...fadeUp} viewport={{ once: true }} className="space-y-6">
          <p className="text-muted-foreground text-base leading-relaxed max-w-4xl">
            RedBot Innovations provides machine vision, computer vision and image processing turnkey solutions with an intent to help manufacturing organisations improve their quality inspection processes.
          </p>
          <p className="text-muted-foreground text-base leading-relaxed max-w-4xl">
            Our aim is to provide high value addition to manufacturing processes like surface defect inspection, presence/absence of parts, total products count and many more. The technology reduces cost of production at all levels, at the same time reducing human errors.
          </p>
          <p className="text-muted-foreground text-base leading-relaxed max-w-4xl">
            Machine Vision is the ability of the computer to see, process and take decisions based on an image that it receives. Here we, the RedBot Innovations with the art of computer vision, vision sensors, vision software, robotics make your production system understand the production quality and production errors thereby lowering manufacturing costs. With the latest state of art Computer Vision Technology, we try to provide vision solutions that even the human eye can't detect with great accuracy at an affordable price. Our motto is to achieve 100% accuracy in production lines.
          </p>
          <p className="text-muted-foreground text-base leading-relaxed max-w-4xl">
            At RedBot Innovations we are highly passionate about delivering high precision quality inspection solutions using computer vision, machine vision and image processing. RedBot Innovations is headquartered in Bangalore and has a team of specialists who are adept in latest vision technologies. As our organisational philosophy we have adopted consultative approach and focus upon developing bespoke solutions that cater to each customer's specific needs. Our endeavour is to make our clients globally competitive and productive.
          </p>
        </motion.section>

        {/* Company Stats */}
        <motion.div {...fadeUp} viewport={{ once: true }} className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {companyStats.map((s, i) => (
            <motion.div
              key={s.label}
              whileHover={{ y: -4, scale: 1.03 }}
              className="glass rounded-xl p-5 text-center chart-shadow hover:glow-red-sm transition-all"
            >
              <p className="text-primary font-bold text-2xl">{s.value}</p>
              <p className="text-muted-foreground text-xs mt-1">{s.label}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Vision / Mission / Values */}
        <motion.section {...fadeUp} viewport={{ once: true }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: Eye, title: "Our Vision", text: "To provide most innovative, smart, vision based solutions for manufacturing, supply chain & business operations." },
            { icon: Target, title: "Our Mission", text: "Digital Innovation: Made in India for the World. We support 'Make in India' initiative by enabling Indian manufacturers to achieve 100% quality inspection." },
            { icon: Shield, title: "Our Values", text: "Trust & Focus on Customer Delight. Consultative approach with bespoke solutions for each customer's specific needs." },
          ].map((item, i) => (
            <motion.div
              key={item.title}
              whileHover={{ y: -6 }}
              className="glass rounded-xl p-6 chart-shadow hover:glow-red-sm transition-all"
            >
              <div className="w-12 h-12 rounded-lg bg-primary/15 flex items-center justify-center mb-4">
                <item.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-bold text-foreground mb-2 text-lg">{item.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{item.text}</p>
            </motion.div>
          ))}
        </motion.section>

        {/* Why Machine Vision */}
        <motion.section {...fadeUp} viewport={{ once: true }} className="space-y-6">
          <h2 className="text-3xl font-bold text-foreground">
            Why <span className="text-gradient-red">Machine Vision</span> is Required
          </h2>
          <p className="text-muted-foreground text-sm max-w-4xl leading-relaxed">
            Today the industrial production of goods is subject to strong international competition. Increasing quality requirements and falling prices had the consequence that production processes had to be optimised and parts must be checked preferably by 100% while production speeds rise. Industrial machine vision provides the most effective and economical solutions.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {whyMV.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="flex items-start gap-3 glass rounded-lg p-4 hover:glow-red-sm transition-all"
              >
                <ChevronRight className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <p className="text-sm text-foreground">{item}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Expertise */}
        <motion.section {...fadeUp} viewport={{ once: true }} className="space-y-6">
          <h2 className="text-3xl font-bold text-foreground">
            Our <span className="text-gradient-red">Expertise</span>
          </h2>
          <div className="flex flex-wrap gap-3">
            {expertise.map((e, i) => (
              <motion.span
                key={e}
                whileHover={{ scale: 1.05 }}
                className="glass rounded-full px-5 py-3 text-sm font-medium text-foreground border border-primary/20 hover:border-primary/50 hover:glow-red-sm transition-all cursor-default"
              >
                {e}
              </motion.span>
            ))}
          </div>
        </motion.section>

        {/* Services */}
        <motion.section {...fadeUp} viewport={{ once: true }} className="space-y-6">
          <h2 className="text-3xl font-bold text-foreground">
            Our <span className="text-gradient-red">Services</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((s, i) => (
              <motion.div
                key={s.title}
                whileHover={{ y: -4 }}
                className="glass rounded-xl p-5 chart-shadow hover:glow-red-sm transition-all"
              >
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Wrench className="w-4 h-4 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground">{s.title}</h3>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Industry Solutions */}
        <motion.section {...fadeUp} viewport={{ once: true }} className="space-y-6">
          <h2 className="text-3xl font-bold text-foreground">
            Industry <span className="text-gradient-red">Solutions</span>
          </h2>
          <p className="text-muted-foreground text-sm max-w-3xl">
            Our solutions are apt for organisations across multiple sectors such as automotive, pharmaceuticals, electronics, semiconductor, solar, food processing, logistics and many others.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {industrySolutions.map((sol, i) => (
              <motion.div
                key={sol.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ y: -4 }}
                className="glass rounded-xl p-5 chart-shadow hover:glow-red-sm transition-all"
              >
                <div className="flex items-center gap-2 mb-3">
                  <Factory className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold text-foreground text-sm">{sol.title}</h3>
                </div>
                <ul className="space-y-1.5">
                  {sol.items.map((item) => (
                    <li key={item} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary/50 mt-1.5 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Achievements */}
        <motion.section {...fadeUp} viewport={{ once: true }} className="space-y-6">
          <h2 className="text-3xl font-bold text-foreground">
            <span className="text-gradient-red">Achievements</span>
          </h2>
          <div className="space-y-3">
            {achievements.map((a, i) => (
              <motion.div
                key={a}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex items-start gap-3 glass rounded-lg p-4 hover:glow-red-sm transition-all"
              >
                <Award className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <p className="text-sm text-foreground">{a}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Contact */}
        <motion.section {...fadeUp} viewport={{ once: true }} className="space-y-6">
          <h2 className="text-3xl font-bold text-foreground">
            Contact <span className="text-gradient-red">Us</span>
          </h2>
          <p className="text-muted-foreground text-sm">
            Hi There, We are looking forward to hearing from you. Please feel free to get in touch, we will get back to you as soon as possible.
          </p>
          <div className="glass rounded-xl p-6 chart-shadow space-y-4">
            <h3 className="font-bold text-foreground text-lg">RedBot Innovations Private Limited</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">Ground Floor, Moti Apartment, KumarKrupa East, West Park Road, Near Shivananda Circle, Bangalore - 560001</p>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-primary flex-shrink-0" />
                <p className="text-sm text-muted-foreground">+91 8277208124</p>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-primary flex-shrink-0" />
                <p className="text-sm text-muted-foreground">sales@redbot.in</p>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground text-center">© All Rights Reserved — RedBot Innovations Private Limited</p>
        </motion.section>
      </div>
    </div>
  );
};

export default About;
