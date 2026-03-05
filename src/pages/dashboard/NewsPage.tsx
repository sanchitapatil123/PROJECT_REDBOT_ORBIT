import { motion } from "framer-motion";
import { Newspaper, ExternalLink, Cpu, Eye, Factory, Zap } from "lucide-react";

const newsArticles = [
  {
    title: "Advances in Machine Vision for Quality Control in 2026",
    description: "New deep learning models have improved defect detection rates by over 40%, revolutionizing manufacturing quality assurance across automotive and electronics industries.",
    source: "Tech Manufacturing Weekly",
    date: "Mar 4, 2026",
    category: "Machine Vision",
    icon: Eye,
  },
  {
    title: "Computer Vision Transforms Warehouse Automation",
    description: "AI-powered visual inspection systems are now capable of processing 10,000+ items per hour with 99.8% accuracy, reducing human error in logistics and supply chain operations.",
    source: "Industry 4.0 Report",
    date: "Mar 3, 2026",
    category: "Computer Vision",
    icon: Cpu,
  },
  {
    title: "Edge AI Deployments in Smart Factories Surge 200%",
    description: "The integration of edge computing with machine vision is enabling real-time defect detection directly on production lines without cloud dependency, cutting latency by 90%.",
    source: "Smart Manufacturing Today",
    date: "Mar 2, 2026",
    category: "Edge AI",
    icon: Zap,
  },
  {
    title: "RedBot Innovations Deploys Vision System at Mahindra Plant",
    description: "RedBot's latest machine vision quality inspection system has been successfully deployed at Mahindra's manufacturing facility, achieving 99.5% defect detection accuracy on casting components.",
    source: "Company Announcement",
    date: "Mar 1, 2026",
    category: "Company News",
    icon: Factory,
  },
  {
    title: "3D Vision Systems Enable Robotic Bin Picking at Scale",
    description: "Next-generation 3D machine vision combined with AI is enabling robots to identify and pick randomly placed objects from bins with unprecedented speed and reliability.",
    source: "Robotics & Automation",
    date: "Feb 28, 2026",
    category: "Machine Vision",
    icon: Eye,
  },
  {
    title: "Thermal Imaging + AI: New Frontier in Predictive Maintenance",
    description: "Combining thermal imaging cameras with deep learning algorithms allows factories to predict equipment failures days in advance, reducing unplanned downtime by up to 60%.",
    source: "Maintenance Technology",
    date: "Feb 27, 2026",
    category: "Computer Vision",
    icon: Cpu,
  },
  {
    title: "RedBot Orbit Platform Reaches 500+ Active Users",
    description: "Our internal upskilling platform, RedBot Orbit, has crossed 500 active users across all departments, with employees completing over 2,000 courses in machine vision and AI.",
    source: "Company Announcement",
    date: "Feb 25, 2026",
    category: "Company News",
    icon: Factory,
  },
  {
    title: "Vision-Guided Robotics Market to Reach $25B by 2028",
    description: "According to the latest market report, the vision-guided robotics market is projected to grow at 15.3% CAGR, driven by demand in automotive, electronics, and pharmaceutical manufacturing.",
    source: "Market Research Today",
    date: "Feb 24, 2026",
    category: "Industry",
    icon: Zap,
  },
];

const NewsPage = () => {
  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold text-foreground">News</motion.h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {newsArticles.map((article, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            whileHover={{ y: -4, scale: 1.01 }}
            className="glass rounded-xl p-6 space-y-3 hover:glow-red-sm transition-all cursor-pointer chart-shadow group"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3 flex-1">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <article.icon className="w-4 h-4 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground text-sm group-hover:text-primary transition-colors">{article.title}</h3>
              </div>
            </div>
            <p className="text-xs text-muted-foreground line-clamp-2">{article.description}</p>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{article.category}</span>
                <span className="text-xs text-muted-foreground">{article.source}</span>
              </div>
              <span className="text-xs text-muted-foreground">{article.date}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default NewsPage;
