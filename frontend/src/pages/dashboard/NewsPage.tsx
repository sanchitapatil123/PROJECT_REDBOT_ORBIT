import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { ExternalLink, Clock, TrendingUp, Plus, Send, Newspaper } from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { API_BASE, SOCKET_URL } from "@/config";
import io from "socket.io-client";
import { cn } from "@/lib/utils";

// Config handled by @/config

const NewsPage = () => {
  const { token, role } = useAuth();
  const isAdmin = role === "admin";
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPublishDialogOpen, setIsPublishDialogOpen] = useState(false);
  const [newsForm, setNewsForm] = useState({ title: "", content: "", category: "General", image_url: "" });

  const fetchNews = async () => {
    try {
      const res = await axios.get(`${API_BASE}/news`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setArticles(res.data || []);
    } catch (err) {
      console.error("Failed to load news", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchNews();

    const socket = io(SOCKET_URL);
    socket.on("news_published", (data) => {
      toast.info(`New internal update: ${data.title}`, {
        icon: <Newspaper className="w-4 h-4 text-red-600" />
      });
      fetchNews();
    });

    return () => { socket.disconnect(); };
  }, [token]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/news`, newsForm, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("News published to all employees");
      setIsPublishDialogOpen(false);
      setNewsForm({ title: "", content: "", category: "General", image_url: "" });
      fetchNews();
    } catch (err) {
      toast.error("Failed to publish news");
    }
  };

  return (
    <div className="h-full flex flex-col gap-8 font-outfit">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-foreground tracking-tighter flex items-center gap-3 uppercase">
            <TrendingUp className="w-8 h-8 text-red-600" /> Intelligence Feed
          </h1>
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] mt-2 opacity-60">Aggregated industrial trends and internal bulletins.</p>
        </div>
        {isAdmin && (
          <Dialog open={isPublishDialogOpen} onOpenChange={setIsPublishDialogOpen}>
            <DialogTrigger asChild>
              <button className="flex items-center gap-3 bg-red-600 text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-red-700 transition shadow-xl shadow-red-500/20 shrink-0">
                <Plus className="w-4 h-4" /> Broadcast Update
              </button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border border-2 max-w-lg rounded-[30px] shadow-2xl">
              <DialogHeader>
                <DialogTitle className="text-xl font-black text-foreground uppercase tracking-tighter">Strategic Broadcast</DialogTitle>
              </DialogHeader>
              <form onSubmit={handlePublish} className="space-y-5 mt-6">
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Subject Line</label>
                  <input required value={newsForm.title} onChange={e=>setNewsForm({...newsForm, title: e.target.value})} className="w-full bg-muted border border-border rounded-xl p-4 outline-none focus:ring-2 focus:ring-red-500 font-bold text-foreground transition-all" />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Core Intel</label>
                  <textarea required value={newsForm.content} onChange={e=>setNewsForm({...newsForm, content: e.target.value})} className="w-full bg-muted border border-border rounded-xl p-4 h-32 outline-none focus:ring-2 focus:ring-red-500 text-foreground font-medium transition-all" />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Visual Asset URL (Optional)</label>
                  <input value={newsForm.image_url} onChange={e=>setNewsForm({...newsForm, image_url: e.target.value})} className="w-full bg-muted border border-border rounded-xl p-4 outline-none focus:ring-2 focus:ring-red-500 text-foreground transition-all" placeholder="https://..." />
                </div>
                <button type="submit" className="w-full bg-red-600 text-white font-black py-4 rounded-2xl hover:bg-red-700 shadow-xl shadow-red-500/20 transition-all flex items-center justify-center gap-3 uppercase tracking-[0.2em] text-[11px]">
                  <Send className="w-5 h-5" /> Execute Broadcast
                </button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="flex-1 overflow-y-auto pb-10 custom-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-20 gap-4">
            <div className="w-12 h-12 rounded-full border-4 border-red-600 border-t-transparent animate-spin" />
            <p className="text-[10px] font-black text-red-600 uppercase tracking-widest animate-pulse">Syncing Feed...</p>
          </div>
        ) : articles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {articles.map((article, idx) => (
              <motion.a
                key={idx}
                href={article.url !== '#' ? article.url : undefined}
                target={article.url !== '#' ? "_blank" : undefined}
                rel="noreferrer"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={cn(
                  "group flex flex-col bg-card border rounded-[30px] overflow-hidden transition-all duration-500",
                  article.isInternal 
                    ? "border-red-600/30 shadow-xl shadow-red-500/5 hover:border-red-600" 
                    : "border-border hover:border-red-600/50 shadow-sm"
                )}
              >
                <div className="w-full h-44 bg-muted overflow-hidden relative">
                  <img 
                    src={article.urlToImage} 
                    alt={article.title} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=800';
                    }}
                  />
                  <div className={cn(
                      "absolute top-4 right-4 px-3 py-1.5 rounded-full text-[8px] font-black uppercase tracking-[0.2em] text-white backdrop-blur-md",
                      article.isInternal ? "bg-red-600" : "bg-black/60 border border-white/10"
                  )}>
                    {article.isInternal ? 'Internal Protocol' : article.source.name}
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="font-black text-foreground leading-tight line-clamp-2 mb-3 group-hover:text-red-600 transition-colors uppercase tracking-tight text-[13px]">
                    {article.title}
                  </h3>
                  <p className="text-[11px] text-muted-foreground line-clamp-3 mb-6 flex-1 font-medium leading-relaxed opacity-70">
                    {article.description}
                  </p>

                  <div className="flex items-center justify-between pt-5 border-t border-border/50">
                    <span className="flex items-center gap-2 text-[9px] font-black text-muted-foreground uppercase tracking-widest">
                      <Clock className="w-3.5 h-3.5 text-red-600" /> 
                      {format(new Date(article.publishedAt || Date.now()), "MMM dd")}
                    </span>
                    {article.url !== '#' && (
                      <span className="flex items-center gap-1.5 text-[9px] font-black text-red-600 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0">
                        Expand <ExternalLink className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </div>
              </motion.a>
            ))}
          </div>
        ) : (
          <div className="text-center p-24 bg-card border-2 border-dashed border-border rounded-[40px] max-w-2xl mx-auto shadow-2xl">
            <Newspaper className="w-20 h-20 mx-auto mb-6 text-muted-foreground opacity-10" />
            <h3 className="text-xl font-black text-foreground uppercase tracking-tighter">Silence in the Grid</h3>
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] mt-3 opacity-60">No strategic updates detected in this cycle.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NewsPage;
