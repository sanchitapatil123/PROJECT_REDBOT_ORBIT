import { useState } from "react";
import { motion } from "framer-motion";
import { Newspaper, ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";

const INDUSTRY_KEYWORDS = [
  "manufacturing", "technology", "software", "hardware", "semiconductor",
  "machine vision", "computer vision", "automation", "robotics", "camera",
  "optical", "sensor", "AI", "industry", "enterprise"
];

const NewsPage = () => {
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const { data: articles, isLoading, refetch } = useQuery<any[]>({
    queryKey: ["industry-news"],
    queryFn: async () => {
      try {
        const response = await fetch(
          `https://newsapi.org/v2/top-headlines?category=technology&language=en&pageSize=30&apiKey=991c7fa21a99401892784a989b38d4c2`
        );
        const data = await response.json();
        if (data.articles) {
          return data.articles.filter((a: any) => a.title && a.title !== "[Removed]").map((a: any) => ({
            ...a,
            category: INDUSTRY_KEYWORDS.find(k => 
              (a.title + " " + (a.description || "")).toLowerCase().includes(k)
            ) || "Technology",
          }));
        }
        return [];
      } catch {
        return [];
      }
    },
    staleTime: 1000 * 60 * 30,
  });

  const categories: string[] = ["all", ...Array.from(new Set((articles || []).map((a: any) => String(a.category))))];
  const filtered = activeCategory === "all" ? articles : articles?.filter((a: any) => a.category === activeCategory);

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm text-muted-foreground">
            Today's Global Industry News — {format(new Date(), "MMMM d, yyyy")}
          </h3>
        </div>
        <Button size="sm" variant="outline" onClick={() => refetch()} className="text-xs">
          <RefreshCw className="w-3 h-3 mr-1" /> Refresh
        </Button>
      </div>

      {/* Category filters */}
      <div className="flex gap-2 flex-wrap">
        {categories.slice(0, 8).map(c => (
          <Button key={c} size="sm" variant={activeCategory === c ? "default" : "outline"} onClick={() => setActiveCategory(c)} className="capitalize text-xs">
            {c}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass rounded-xl p-5 animate-pulse">
              <div className="h-32 bg-muted rounded-lg mb-3" />
              <div className="h-4 bg-muted rounded w-3/4 mb-2" />
              <div className="h-3 bg-muted rounded w-full" />
            </div>
          ))}
        </div>
      ) : filtered && filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((article: any, i: number) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              whileHover={{ y: -4 }}
              className="glass rounded-xl overflow-hidden group cursor-pointer"
              onClick={() => window.open(article.url, "_blank")}
            >
              {article.urlToImage && (
                <div className="h-36 overflow-hidden">
                  <img src={article.urlToImage} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
              )}
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize">{article.category}</span>
                  <span className="text-xs text-muted-foreground">{article.source?.name}</span>
                </div>
                <h4 className="font-semibold text-sm mb-1 line-clamp-2 group-hover:text-primary transition-colors">{article.title}</h4>
                <p className="text-xs text-muted-foreground line-clamp-2">{article.description}</p>
                <div className="mt-3 flex items-center gap-1 text-xs text-primary">
                  Read More <ExternalLink className="w-3 h-3" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16 glass rounded-xl">
          <Newspaper className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
          <p className="text-muted-foreground">Unable to fetch today's industry news</p>
          <p className="text-xs text-muted-foreground mt-1">Please try again later</p>
        </motion.div>
      )}
    </div>
  );
};

export default NewsPage;
