import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, Play, FileText } from "lucide-react";
import { Progress } from "@/components/ui/progress";

const CoursesPage = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchCourses = async () => {
      const { data } = await supabase.from("courses").select("*");
      if (data) {
        const { data: progress } = await supabase.from("course_progress").select("*").eq("user_id", user.id);
        const progressMap = new Map((progress || []).map((p: any) => [p.course_id, p]));
        setCourses(data.map((c: any) => ({ ...c, progress: (progressMap.get(c.id) as any)?.progress || 0 })));
      }
    };
    fetchCourses();
  }, [user]);

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">
        Courses
      </motion.h2>

      {courses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((course, i) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-xl p-6 space-y-4 hover:glow-red-sm transition-shadow"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">{course.title}</h3>
                  {course.description && <p className="text-sm text-muted-foreground mt-1">{course.description}</p>}
                </div>
              </div>
              <Progress value={course.progress} className="h-2" />
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{course.progress}% complete</span>
                <div className="flex gap-2">
                  {course.video_url && (
                    <a href={course.video_url} target="_blank" rel="noreferrer" className="text-xs flex items-center gap-1 text-primary hover:underline">
                      <Play className="w-3 h-3" /> Video
                    </a>
                  )}
                  {course.pdf_url && (
                    <a href={course.pdf_url} target="_blank" rel="noreferrer" className="text-xs flex items-center gap-1 text-red-light hover:underline">
                      <FileText className="w-3 h-3" /> PDF
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="glass rounded-xl p-12 text-center">
          <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No courses available yet. Admin will add courses soon.</p>
        </div>
      )}
    </div>
  );
};

export default CoursesPage;
