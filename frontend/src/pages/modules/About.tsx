import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Factory, ChevronRight, MapPin, Phone, Mail, CheckCircle, Cpu, Shield, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import redBotLogo from "@/assets/redbot-logo.webp";


const fadeUp = { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 } };

const expertise = [
  "Machine Vision", "Computer Vision", "Image Processing",
  "Robotics and Machine Guidance", "Industrial Automation", "Customised Inspection Systems",
];

const benefits = [
  "100% quality control. Guaranteed quality is a decisive buying and pricing point towards your customers.",
  "100% machine utilisation.",
  "Production gets more efficient and economical.",
  "Reduces workload on human resources.",
  "Flexible systems allow for a very fast conversion of the production.",
  "Changeover times are minimised.",
  "Your delivery reliability increases. Downtime at your customers is prevented in this way.",
  "Our vision based quality systems are preferred more so by manufacturing companies as quality products, especially 'export' oriented products can be improved.",
];

const industrySolutions = [
  {
    title: "Automotive",
    items: ["Assembly Inspection", "Weld Inspection", "3D Measurement", "Pattern Matching", "Surface Defects", "Sorting"],
  },
  {
    title: "Pharmaceuticals",
    items: ["Label Inspection", "Blister Pack Inspection", "Liquid Level Inspection", "Contamination Check", "Optical Character Reading", "Lotion Tube Tamper Proof Seal Check"],
  },
  {
    title: "Food and Agriculture",
    items: ["Fruits and Vegetables Grade Inspection", "Seed Quality Inspection", "Assembly Inspection", "Seed Packaging Inspection", "Fruit Sorting based on Quality"],
  },
  {
    title: "Solar & Semiconductor",
    items: ["Micro Crack Inspection", "Crystal Fraction Inspection", "Texture Inspection", "Coating Inspection", "Print Inspection", "String and Lamination Inspection"],
  },
  {
    title: "Beverages",
    items: ["Contamination Check", "Liquid Level Inspection", "Cap and Seal detection", "Bottle defect Check", "Label and Print Reading", "Bottle Counting"],
  },
  {
    title: "Electronics",
    items: ["PCB Inspection", "3D Solder Inspection", "Electronic Assembly Inspection", "Wafer and Mask Inspection", "Foam Leak Inspection", "Electronic Switch Assembly Inspection"],
  },
  {
    title: "Medical Devices",
    items: ["Lot Code and Labelling Verification", "Seal Integrity Inspection", "Electronic Assembly Inspection", "Wafer and Mask Inspection", "Foam Leak Inspection", "Electronic Switch Assembly Inspection"],
  },
  {
    title: "Printing & Packaging",
    items: ["Print Overlap Inspection", "Embossing Inspection", "Punch Orientation Inspection", "Uneven Print Inspection", "Color Verification", "Bleeding and Stains Inspection"],
  },
];

const contactInfo = {
  name: "RedBot Innovations Private Limited",
  address: "Ground Floor, Moti Apartment, KumarKrupa East, West Park Road, Near Shivananda Circle, Bangalore - 560001",
  phone: "+91 8277208124",
  email: "sales@redbot.in"
};

const About = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-black relative overflow-hidden font-outfit text-white">

      
      {/* Background Video */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-black/40 z-10" />
        <video autoPlay muted loop playsInline className="w-full h-full object-cover opacity-70">
          <source src="https://v1.pinimg.com/videos/mc/720p/47/45/ed/4745ed0eec38a43cea86f373a08d179e.mp4" type="video/mp4" />
        </video>
      </div>
      
      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-12 space-y-32">
        {/* Hero Header Section */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="text-center md:text-left">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-12">
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative shrink-0">
              <div className="absolute inset-[-30px] rounded-full bg-red-600/30 blur-3xl animate-pulse" />
              <img src={redBotLogo} alt="RedBot" className="w-48 h-48 object-contain relative z-10" />
            </motion.div>
            <div className="space-y-8 max-w-4xl">
              <h1 className="text-6xl md:text-8xl font-black tracking-tighter uppercase leading-none">
                <span className="text-red-600">RED</span>BOT <br />
                <span className="text-white">INNOVATIONS</span>
              </h1>
              <p className="text-2xl font-bold text-red-100/90 leading-relaxed max-w-2xl">
                "RedBot Innovations provides machine vision, computer vision and image processing turnkey solutions to help manufacturing organisations improve their quality inspection processes."
              </p>
            </div>
          </div>
        </motion.div>

        {/* Intro & Why Machine Vision */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
          <motion.section {...fadeUp} className="space-y-8">
            <h2 className="text-3xl font-black text-red-600 uppercase tracking-widest">Our Mission</h2>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Our aim is to provide high value addition to manufacturing processes like surface defect inspection, presence/absence of parts, total products count and many more. The technology reduces cost of production at all levels, at the same time reducing human errors.
            </p>
            <div className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 backdrop-blur-sm">
              <h3 className="text-xl font-bold text-white mb-4">Why Machine Vision is Required?</h3>
              <p className="text-muted-foreground leading-relaxed">
                Today the industrial production of goods is subject to strong international competition. Increasing quality requirements and falling prices had the consequence that the production processes had to be optimised and that parts must be checked preferably by 100% while the production speeds rise. Industrial machine vision provides the most effective and economical solutions for these problems.
              </p>
            </div>
          </motion.section>

          <motion.section {...fadeUp} className="space-y-8">
             <div className="bg-red-600/10 border border-red-600/20 rounded-[40px] p-10 space-y-6">
                <div className="flex items-center gap-4">
                   <Shield className="w-10 h-10 text-red-600" />
                   <h2 className="text-3xl font-black uppercase tracking-tighter italic">Make In India</h2>
                </div>
                <p className="text-lg text-red-50/80 leading-relaxed">
                  We support the <strong>''Make in India''</strong> initiative by enabling Indian manufacturers to achieve 100% quality inspection and thereby compete on global level by adhering to world-class quality levels.
                </p>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 bg-white/[0.02] border border-white/5 rounded-2xl">
                   <Cpu className="w-8 h-8 text-red-600 mb-4" />
                   <h4 className="font-bold mb-2">Customized Solutions</h4>
                   <p className="text-sm text-muted-foreground">Highly customised automated vision solutions using computer vision and image processing algorithms.</p>
                </div>
                <div className="p-6 bg-white/[0.02] border border-white/5 rounded-2xl">
                   <Zap className="w-8 h-8 text-red-600 mb-4" />
                   <h4 className="font-bold mb-2">Robust Automation</h4>
                   <p className="text-sm text-muted-foreground">Expertise in computer vision algorithms creates a robust automation system to increase system efficiency.</p>
                </div>
             </div>
          </motion.section>
        </div>

        {/* How our technology helps you */}
        <motion.section {...fadeUp} className="space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-[0.2em]">How Our Technology <span className="text-red-600">Helps You</span></h2>
            <div className="h-1 w-40 bg-red-600 mx-auto rounded-full" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {benefits.map((b, i) => (
              <motion.div 
                key={i} 
                whileHover={{ y: -10, backgroundColor: "rgba(255, 255, 255, 0.05)" }}
                className="bg-white/[0.02] rounded-[32px] p-8 border border-white/10 transition-all group"
              >
                <div className="w-12 h-12 rounded-2xl bg-red-600/10 flex items-center justify-center mb-6 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed group-hover:text-white transition-colors">{b}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* About Us Detailed */}
        <motion.section {...fadeUp} className="bg-gradient-to-br from-white/[0.03] to-transparent border border-white/10 rounded-[60px] p-12 lg:p-24 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-[500px] h-[500px] bg-red-600/10 blur-[120px] rounded-full" />
          <div className="max-w-4xl space-y-12 relative z-10">
            <h2 className="text-5xl font-black uppercase tracking-tighter">About Us</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 text-muted-foreground text-lg leading-relaxed">
              <div className="space-y-6">
                <p>
                  Machine Vision is the ability of the computer to see, process and take decisions based on a image that receives. Here we, the RedBot Innovations with the art of computer vision, vision sensors, vision software, robotics makes your production system to understand the production quality and production errors thereby lowering manufacturing costs.
                </p>
                <p>
                  With the latest state of art Computer vision Technology, we tries to provide the vision solutions those even the Human eye can’t detect with a great accuracy at an affordable price. Our motto is to achieve 100% accuracy in production lines.
                </p>
              </div>
              <div className="space-y-6">
                <p>
                  At RedBot Innovations we are highly passionate about delivering high precision quality inspection solutions using computer vision, machine vision and image processing. RedBot Innovations is headquartered in Bangalore and has a team of specialists who are adept in latest vision technologies.
                </p>
                <p>
                  As our organisational philosophy we have adopted consultative approach and focus upon developing bespoke solutions that cater to each customer’s specific needs. Our endeavour is to make our clients globally competitive and productive.
                </p>
              </div>
            </div>
            
            <div className="pt-8 border-t border-white/10">
               <h3 className="text-xl font-bold uppercase tracking-widest text-red-600 mb-8">Our Core Expertise</h3>
               <div className="flex flex-wrap gap-4">
                  {expertise.map((item) => (
                    <span key={item} className="px-6 py-3 bg-white/5 border border-white/10 rounded-full text-sm font-bold hover:border-red-600 transition-colors cursor-default">
                      {item}
                    </span>
                  ))}
               </div>
            </div>
          </div>
        </motion.section>

        {/* Industry Solutions */}
        <motion.section {...fadeUp} className="space-y-16">
          <div className="flex flex-col md:flex-row justify-between items-end gap-8">
            <div className="space-y-4">
              <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tighter">Industry <span className="text-red-600">Solutions</span></h2>
              <p className="text-muted-foreground text-xl max-w-2xl leading-relaxed">
                Our solutions are apt for organisations across multiple sectors such as automotive, pharmaceuticals, electronics, semiconductor, solar, food processing, logistics and many others.
              </p>
            </div>
            <div className="hidden md:block h-px flex-grow bg-white/10 mx-12 mb-4" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {industrySolutions.map((sol, i) => (
              <motion.div 
                key={sol.title} 
                whileHover={{ scale: 1.02 }}
                className="bg-white/[0.01] rounded-[40px] p-10 border border-white/10 hover:border-red-600/50 transition-all group relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-red-600/5 blur-3xl -z-10 group-hover:bg-red-600/10 transition-colors" />
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 rounded-xl bg-red-600/10 flex items-center justify-center group-hover:bg-red-600 transition-colors">
                    <Factory className="w-6 h-6 text-red-600 group-hover:text-white" />
                  </div>
                  <h3 className="font-black text-white uppercase tracking-wider text-sm">{sol.title}</h3>
                </div>
                <ul className="space-y-4">
                  {sol.items.map((item) => (
                    <li key={item} className="text-sm text-muted-foreground flex items-start gap-3 group/li hover:text-white transition-colors">
                      <ChevronRight className="w-4 h-4 text-red-600 mt-0.5" />
                      {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Contact Us Hub */}
        <motion.section {...fadeUp} className="grid grid-cols-1 lg:grid-cols-2 gap-16 bg-white/[0.02] rounded-[60px] border border-white/10 p-12 lg:p-20 backdrop-blur-md relative overflow-hidden">
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-red-600/5 blur-[100px] -z-10" />
          <div className="space-y-12">
            <div className="space-y-6">
              <h2 className="text-5xl font-black uppercase tracking-tighter">Get In <span className="text-red-600">Touch</span></h2>
              <p className="text-xl text-muted-foreground leading-relaxed">
                Hi There, We are looking forward to hearing from you. Please feel free to get in touch via the form below, we will get back to you as soon as possible.
              </p>
            </div>
            
            <div className="space-y-10">
              <div className="flex gap-8 items-start group">
                <div className="w-16 h-16 rounded-2xl bg-red-600/10 flex items-center justify-center shrink-0 group-hover:bg-red-600 transition-colors duration-500">
                  <MapPin className="w-8 h-8 text-red-600 group-hover:text-white transition-colors" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-2 uppercase tracking-widest text-xs">Headquarters</h4>
                  <p className="text-lg text-muted-foreground leading-relaxed max-w-sm">{contactInfo.address}</p>
                </div>
              </div>
              
              <div className="flex gap-8 items-center group">
                <div className="w-16 h-16 rounded-2xl bg-red-600/10 flex items-center justify-center shrink-0 group-hover:bg-red-600 transition-colors duration-500">
                  <Phone className="w-8 h-8 text-red-600 group-hover:text-white transition-colors" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-2 uppercase tracking-widest text-xs">Direct Line</h4>
                  <p className="text-lg text-muted-foreground">{contactInfo.phone}</p>
                </div>
              </div>

              <div className="flex gap-8 items-center group">
                <div className="w-16 h-16 rounded-2xl bg-red-600/10 flex items-center justify-center shrink-0 group-hover:bg-red-600 transition-colors duration-500">
                  <Mail className="w-8 h-8 text-red-600 group-hover:text-white transition-colors" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-2 uppercase tracking-widest text-xs">Email Exchange</h4>
                  <p className="text-lg text-muted-foreground">{contactInfo.email}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-black/40 rounded-[40px] p-10 lg:p-12 border border-white/10 shadow-2xl">
            <form className="space-y-8" onSubmit={(e) => { e.preventDefault(); }}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="text-xs font-black uppercase tracking-widest text-red-600 ml-1">Your Name</label>
                  <input type="text" placeholder="Full Name" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm focus:border-red-600 transition-all outline-none placeholder:text-white/20" required />
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-black uppercase tracking-widest text-red-600 ml-1">Your Email</label>
                  <input type="email" placeholder="Email Address" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm focus:border-red-600 transition-all outline-none placeholder:text-white/20" required />
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-xs font-black uppercase tracking-widest text-red-600 ml-1">Subject</label>
                <input type="text" placeholder="Project Subject" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm focus:border-red-600 transition-all outline-none placeholder:text-white/20" required />
              </div>
              <div className="space-y-3">
                <label className="text-xs font-black uppercase tracking-widest text-red-600 ml-1">Message</label>
                <textarea rows={5} placeholder="How can we help your process?" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm focus:border-red-600 transition-all outline-none resize-none placeholder:text-white/20" required />
              </div>
              <Button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-black uppercase tracking-[0.2em] py-8 rounded-2xl shadow-2xl shadow-red-600/30 group transition-all">
                Send Intelligence Report
                <ChevronRight className="w-5 h-5 ml-3 group-hover:translate-x-2 transition-transform" />
              </Button>
            </form>
          </div>
        </motion.section>

        <footer className="text-center pt-20 pb-20 border-t border-white/5">
          <p className="text-xs font-black uppercase tracking-[0.6em] text-muted-foreground opacity-50">
            © 2026 RedBot Innovations Private Limited — Tactical Intelligence Module
          </p>
        </footer>
      </div>
    </div>
  );
};

export default About;
