import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { ExternalLink, Clock, TrendingUp, Plus, Send, Newspaper } from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import io from "socket.io-client";

const SOCKET_URL = "http://localhost:5000";

const NewsPage = () => {
  const { token, role } = useAuth();
  const isAdmin = role === "admin";
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPublishDialogOpen, setIsPublishDialogOpen] = useState(false);
  const [newsForm, setNewsForm] = useState({ title: "", content: "", category: "General", image_url: "" });

  const fetchNews = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/news", {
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
      await axios.post("http://localhost:5000/api/news", newsForm, {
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
    <div className="h-full flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-red-600" /> Latest Insights
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Aggregated industry trends and internal company updates.</p>
        </div>
        {isAdmin && (
          <Dialog open={isPublishDialogOpen} onOpenChange={setIsPublishDialogOpen}>
            <DialogTrigger asChild>
              <button className="flex items-center gap-2 bg-gray-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-black transition shadow-lg shrink-0">
                <Plus className="w-4 h-4" /> Publish Update
              </button>
            </DialogTrigger>
            <DialogContent className="glass-strong border-sidebar-border max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">Publish Internal News</DialogTitle>
              </DialogHeader>
              <form onSubmit={handlePublish} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-gray-400">Title</label>
                  <input required value={newsForm.title} onChange={e=>setNewsForm({...newsForm, title: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-red-500 font-bold" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-gray-400">Content</label>
                  <textarea required value={newsForm.content} onChange={e=>setNewsForm({...newsForm, content: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 h-32 outline-none focus:ring-2 focus:ring-red-500" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-gray-400">Image URL (Optional)</label>
                  <input value={newsForm.image_url} onChange={e=>setNewsForm({...newsForm, image_url: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-red-500" placeholder="https://..." />
                </div>
                <button type="submit" className="w-full bg-red-600 text-white font-black py-4 rounded-xl hover:bg-red-700 shadow-xl transition flex items-center justify-center gap-2">
                  <Send className="w-5 h-5" /> Push to Feed
                </button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="flex-1 overflow-y-auto pb-6">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <div className="w-10 h-10 rounded-full border-4 border-red-500 border-t-transparent animate-spin" />
          </div>
        ) : articles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {articles.map((article, idx) => (
              <motion.a
                key={idx}
                href={article.url !== '#' ? article.url : undefined}
                target={article.url !== '#' ? "_blank" : undefined}
                rel="noreferrer"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={`group flex flex-col glass-strong rounded-2xl overflow-hidden border transition-all duration-300 ${article.isInternal ? 'border-red-200 bg-red-50/20 shadow-red-100 shadow-md' : 'border-sidebar-border hover:border-red-100 shadow-sm'}`}
              >
                <div className="w-full h-48 bg-gray-100 overflow-hidden relative">
                  <img 
                    src={article.urlToImage} 
                    alt={article.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x200?text=News+Update';
                    }}
                  />
                  <div className={`absolute top-0 right-0 m-3 px-3 py-1 backdrop-blur-md rounded-full text-[10px] font-black uppercase tracking-widest text-white ${article.isInternal ? 'bg-red-600' : 'bg-black/60'}`}>
                    {article.isInternal ? 'INTERNAL' : article.source.name}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-bold text-gray-900 leading-snug line-clamp-2 mb-2 group-hover:text-red-600 transition-colors uppercase tracking-tight text-sm">
                    {article.title}
                  </h3>
                  <p className="text-xs text-gray-500 line-clamp-3 mb-4 flex-1 font-medium leading-relaxed">
                    {article.description}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-4 border-t border-sidebar-border tracking-widest font-black uppercase">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-red-400" /> 
                      {format(new Date(article.publishedAt), "MMM dd, yyyy")}
                    </span>
                    {article.url !== '#' && (
                      <span className="flex items-center gap-1 hover:text-red-600 transition-colors">
                        Expand <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
                      </span>
                    )}
                  </div>
                </div>
              </motion.a>
            ))}
          </div>
        ) : (
          <div className="text-center p-24 text-muted-foreground glass-strong rounded-3xl border-2 border-dashed border-sidebar-border max-w-2xl mx-auto">
            <Newspaper className="w-16 h-16 mx-auto mb-4 opacity-10" />
            <h3 className="text-xl font-bold text-gray-400">No updates discovered</h3>
            <p className="text-sm mt-1">Try refreshing or check back later for internal bulletins.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NewsPage;
