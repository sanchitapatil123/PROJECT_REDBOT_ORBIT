import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Search, CheckCircle2, Play, FileText, X, ExternalLink, PlayCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const UpskillPage = () => {
  const { user, token } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  const { data: courseProgress, isLoading } = useQuery({
    queryKey: ["course-progress", user?.id],
    queryFn: async () => {
      const res = await axios.get("http://localhost:5000/api/courses/progress", authHeader);
      return res.data || [];
    },
    enabled: !!token,
  });

  const markComplete = useMutation({
    mutationFn: async (id: string) => {
      await axios.patch(`http://localhost:5000/api/courses/progress/${id}`, {
        completed: true,
        progress: 100
      }, authHeader);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-progress"] });
      toast.success("Congratulations! Course marked as completed.");
    },
  });

  const categories = ["all", "Software", "Hardware", "Electrical"];
  const filtered = (courseProgress || []).filter((cp: any) => {
    const course = cp.courses;
    if (!course) return false;
    const matchSearch = course.title.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "all" || course.category === category;
    return matchSearch && matchCat;
  });

  const getYouTubeEmbedUrl = (url: string) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : url;
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-md">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search your assigned courses..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            className="pl-11 bg-white/5 border-white/10 h-11 rounded-xl focus:ring-primary" 
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
          {categories.map(c => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
                category === c 
                  ? "bg-primary text-white border-primary glow-red-sm" 
                  : "bg-white/5 text-muted-foreground border-white/10 hover:bg-white/10"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3].map(i => <div key={i} className="h-64 bg-white/5 rounded-2xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 bg-white/5 rounded-3xl border border-dashed border-white/10">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <BookOpen className="w-10 h-10 text-primary opacity-50" />
          </div>
          <h3 className="text-xl font-bold text-foreground">No Courses Assigned</h3>
          <p className="text-muted-foreground mt-2 max-w-sm mx-auto">Your assigned learning modules will appear here once the administrator allocates them to your profile.</p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((cp: any, i: number) => {
            const course = cp.courses;
            return (
              <motion.div 
                key={cp.id} 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                transition={{ delay: i * 0.1 }}
                className="group relative flex flex-col bg-white/5 border border-white/10 rounded-3xl overflow-hidden hover:border-primary/30 transition-all hover:shadow-2xl hover:shadow-primary/5"
              >
                {/* Status Badge */}
                <div className="absolute top-4 right-4 z-10">
                  {cp.completed ? (
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-[10px] font-bold uppercase tracking-tight backdrop-blur-md border border-green-500/20">
                      <CheckCircle2 className="w-3 h-3" /> Completed
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-400 text-[10px] font-bold uppercase tracking-tight backdrop-blur-md border border-yellow-500/20">
                      <Play className="w-3 h-3" /> In Progress
                    </span>
                  )}
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center border border-primary/20">
                      <BookOpen className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-bold text-foreground leading-tight">{course?.title}</h4>
                      <span className="text-[10px] font-bold text-primary uppercase tracking-widest">{course?.category || "General"}</span>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground mb-6 line-clamp-3 leading-relaxed">
                    {course?.description || "Master this module to enhance your professional skills within the RedBot Orbit ecosystem."}
                  </p>

                  <div className="mt-auto space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        <span>Course Completion</span>
                        <span>{cp.progress}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/5">
                        <motion.div 
                          initial={{ width: 0 }} 
                          animate={{ width: `${cp.progress}%` }} 
                          className="h-full bg-primary shadow-[0_0_10px_rgba(239,68,68,0.5)]" 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {course?.video_url && (
                        <Button 
                          onClick={() => setSelectedVideo(getYouTubeEmbedUrl(course.video_url))}
                          className="bg-primary hover:bg-primary/90 text-white font-bold text-xs uppercase tracking-wider py-5 rounded-2xl glow-red-sm"
                        >
                          <PlayCircle className="w-4 h-4 mr-2" /> Play Video
                        </Button>
                      )}
                      {course?.pdf_url && (
                        <Button 
                          variant="outline" 
                          onClick={() => window.open(course.pdf_url, "_blank")}
                          className="border-white/10 hover:bg-white/5 text-foreground font-bold text-xs uppercase tracking-wider py-5 rounded-2xl"
                        >
                          <FileText className="w-4 h-4 mr-2" /> View PDF
                        </Button>
                      )}
                      {!cp.completed && (
                        <Button 
                          onClick={() => markComplete.mutate(cp.id)}
                          className={`col-span-2 mt-2 bg-green-600 hover:bg-green-700 text-white font-bold text-xs uppercase tracking-widest py-6 rounded-2xl ${course?.video_url || course?.pdf_url ? "" : "col-span-2"}`}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-2" /> Mark as Completed
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Video Modal */}
      <AnimatePresence>
        {selectedVideo && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.9, opacity: 0 }} 
              className="relative w-full max-w-5xl aspect-video bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/10"
            >
              <button 
                onClick={() => setSelectedVideo(null)}
                className="absolute top-4 right-4 z-50 w-10 h-10 bg-black/50 hover:bg-black rounded-full flex items-center justify-center border border-white/20 text-white transition-all"
              >
                <X className="w-6 h-6" />
              </button>
              <iframe 
                src={selectedVideo} 
                className="w-full h-full" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowFullScreen 
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UpskillPage;
