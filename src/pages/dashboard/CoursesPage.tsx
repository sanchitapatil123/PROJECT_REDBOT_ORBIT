import { useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Search, CheckCircle2, Play, ExternalLink } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const CoursesPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const { data: courseProgress } = useQuery({
    queryKey: ["course-progress", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase.from("course_progress").select("*, courses(*)").eq("user_id", user.id);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const markComplete = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("course_progress").update({ completed: true, progress: 100 }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-progress"] });
      toast.success("Course marked as completed!");
    },
  });

  const categories: string[] = ["all", ...Array.from(new Set((courseProgress || []).map((cp: any) => String(cp.courses?.category || "General"))))];
  const filtered = (courseProgress || []).filter((cp: any) => {
    const course = cp.courses;
    if (!course) return false;
    const matchSearch = course.title.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "all" || course.category === category;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search courses..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {categories.map(c => (
            <Button key={c} size="sm" variant={category === c ? "default" : "outline"} onClick={() => setCategory(c)} className="capitalize text-xs">
              {c}
            </Button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16 glass rounded-xl">
          <BookOpen className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
          <p className="text-muted-foreground">No courses assigned yet</p>
          <p className="text-xs text-muted-foreground mt-1">Courses will appear here when assigned by Admin</p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((cp: any, i: number) => {
            const course = cp.courses;
            return (
              <motion.div key={cp.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -4 }} className="glass rounded-xl p-5 group">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-primary" />
                  </div>
                  {cp.completed ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/15 text-green-700 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Done</span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/15 text-yellow-700">In Progress</span>
                  )}
                </div>
                <h4 className="font-semibold text-sm mb-1">{course?.title}</h4>
                <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{course?.description || "No description"}</p>
                {course?.category && <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{course.category}</span>}
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">{cp.progress}%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${cp.progress}%` }} />
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  {course?.video_url && (
                    <Button size="sm" variant="outline" className="text-xs" onClick={() => window.open(course.video_url, "_blank")}>
                      <Play className="w-3 h-3 mr-1" /> Watch
                    </Button>
                  )}
                  {course?.pdf_url && (
                    <Button size="sm" variant="outline" className="text-xs" onClick={() => window.open(course.pdf_url, "_blank")}>
                      <ExternalLink className="w-3 h-3 mr-1" /> PDF
                    </Button>
                  )}
                  {!cp.completed && (
                    <Button size="sm" className="text-xs ml-auto" onClick={() => markComplete.mutate(cp.id)}>
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Complete
                    </Button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CoursesPage;
