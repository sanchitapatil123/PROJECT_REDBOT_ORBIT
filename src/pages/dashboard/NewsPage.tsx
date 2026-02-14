import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Newspaper, ExternalLink } from "lucide-react";

const NewsPage = () => {
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Using a free news API (GNews)
    const fetchNews = async () => {
      try {
        const res = await fetch("https://gnews.io/api/v4/search?q=machine+vision+OR+computer+vision&lang=en&max=10&apikey=demo");
        if (res.ok) {
          const data = await res.json();
          setArticles(data.articles || []);
        }
      } catch {
        // Fallback mock data for when API is unavailable
        setArticles([
          { title: "Advances in Machine Vision for Quality Control", description: "New ML models improve defect detection by 40%.", url: "#", publishedAt: new Date().toISOString(), source: { name: "Tech News" } },
          { title: "Computer Vision in Manufacturing 2026", description: "How CV is transforming production lines worldwide.", url: "#", publishedAt: new Date().toISOString(), source: { name: "Industry Today" } },
          { title: "AI-Powered Visual Inspection Systems", description: "Latest developments in automated visual inspection.", url: "#", publishedAt: new Date().toISOString(), source: { name: "AI Weekly" } },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchNews();
  }, []);

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">News</motion.h2>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="glass rounded-xl p-6 h-40 animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {articles.map((article, i) => (
            <motion.a
              key={i}
              href={article.url}
              target="_blank"
              rel="noreferrer"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-xl p-6 space-y-3 hover:glow-red-sm transition-shadow group cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <h3 className="font-semibold text-foreground text-sm group-hover:text-primary transition-colors">{article.title}</h3>
                <ExternalLink className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-2" />
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2">{article.description}</p>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{article.source?.name}</span>
                <span>{new Date(article.publishedAt).toLocaleDateString()}</span>
              </div>
            </motion.a>
          ))}
        </div>
      )}
    </div>
  );
};

export default NewsPage;
