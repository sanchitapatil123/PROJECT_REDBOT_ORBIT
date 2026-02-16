import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, Play, FileText, ChevronLeft, StickyNote, Save, X, PartyPopper, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent } from "@/components/ui/dialog";

const motivationalMessages = [
  "Keep going, keep learning! 🚀",
  "You're making amazing progress! 💪",
  "Knowledge is power! ⚡",
  "Every lesson brings you closer to mastery! 🎯",
  "Stay curious, stay brilliant! ✨",
];

const CoursesPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<any | null>(null);
  const [notes, setNotes] = useState("");
  const [savedNotes, setSavedNotes] = useState<any[]>([]);
  const [showVideo, setShowVideo] = useState(false);
  const [showPdf, setShowPdf] = useState(false);
  const [celebrationOpen, setCelebrationOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fetchCourses = async () => {
      const { data } = await supabase.from("courses").select("*");
      if (data) {
        const { data: progress } = await supabase.from("course_progress").select("*").eq("user_id", user.id);
        const progressMap = new Map((progress || []).map((p: any) => [p.course_id, p]));
        setCourses(data.map((c: any) => ({ ...c, progress: (progressMap.get(c.id) as any)?.progress || 0, progressId: (progressMap.get(c.id) as any)?.id })));
      }
    };
    fetchCourses();
  }, [user]);

  const loadNotes = async (courseId: string) => {
    if (!user) return;
    const { data } = await supabase.from("notes").select("*").eq("user_id", user.id).eq("course_id", courseId).order("created_at", { ascending: false });
    setSavedNotes(data || []);
  };

  const openCourse = (course: any) => {
    setSelectedCourse(course);
    setShowVideo(false);
    setShowPdf(false);
    setNotes("");
    loadNotes(course.id);
  };

  const saveNote = async () => {
    if (!user || !selectedCourse || !notes.trim()) return;
    await supabase.from("notes").insert({ user_id: user.id, course_id: selectedCourse.id, content: notes });
    toast({ title: "Note saved! 📝" });
    setNotes("");
    loadNotes(selectedCourse.id);
  };

  const updateProgress = async (courseId: string, newProgress: number) => {
    if (!user) return;
    const course = courses.find(c => c.id === courseId);
    if (!course) return;

    if (course.progressId) {
      await supabase.from("course_progress").update({ progress: newProgress, completed: newProgress >= 100 }).eq("id", course.progressId);
    } else {
      await supabase.from("course_progress").insert({ user_id: user.id, course_id: courseId, progress: newProgress, completed: newProgress >= 100 });
    }

    setCourses(prev => prev.map(c => c.id === courseId ? { ...c, progress: newProgress } : c));
    if (selectedCourse?.id === courseId) setSelectedCourse((prev: any) => ({ ...prev, progress: newProgress }));

    if (newProgress >= 100) {
      setCelebrationOpen(true);
    } else if (newProgress % 25 === 0 && newProgress > 0) {
      toast({ title: motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)] });
    }
  };

  if (selectedCourse) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setSelectedCourse(null)}>
            <ChevronLeft className="w-4 h-4 mr-1" /> Back to Courses
          </Button>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="glass rounded-xl p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-primary/15 flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h2 className="font-display text-xl font-bold text-foreground">{selectedCourse.title}</h2>
                {selectedCourse.description && <p className="text-sm text-muted-foreground mt-1">{selectedCourse.description}</p>}
                {selectedCourse.category && <span className="inline-block mt-2 text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">{selectedCourse.category}</span>}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Progress</span>
                <span className="text-foreground font-semibold">{selectedCourse.progress}%</span>
              </div>
              <Progress value={selectedCourse.progress} className="h-3" />
              {selectedCourse.progress < 100 && (
                <div className="flex gap-2 mt-2">
                  <Button size="sm" variant="outline" onClick={() => updateProgress(selectedCourse.id, Math.min(selectedCourse.progress + 10, 100))}>
                    +10% Progress
                  </Button>
                  <Button size="sm" className="glow-red" onClick={() => updateProgress(selectedCourse.id, 100)}>
                    Mark Complete
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Media Buttons */}
          <div className="flex gap-3">
            {selectedCourse.video_url && (
              <Button variant={showVideo ? "default" : "outline"} onClick={() => { setShowVideo(!showVideo); setShowPdf(false); }} className={showVideo ? "glow-red" : ""}>
                <Play className="w-4 h-4 mr-2" /> {showVideo ? "Hide Video" : "Watch Video"}
              </Button>
            )}
            {selectedCourse.pdf_url && (
              <Button variant={showPdf ? "default" : "outline"} onClick={() => { setShowPdf(!showPdf); setShowVideo(false); }} className={showPdf ? "glow-red" : ""}>
                <FileText className="w-4 h-4 mr-2" /> {showPdf ? "Hide PDF" : "View Materials"}
              </Button>
            )}
          </div>

          {/* Video Player */}
          <AnimatePresence>
            {showVideo && selectedCourse.video_url && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="glass rounded-xl overflow-hidden">
                <div className="aspect-video w-full">
                  <iframe
                    src={selectedCourse.video_url}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title={selectedCourse.title}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* PDF Viewer */}
          <AnimatePresence>
            {showPdf && selectedCourse.pdf_url && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="glass rounded-xl overflow-hidden">
                <div className="w-full" style={{ height: "70vh" }}>
                  <iframe
                    src={selectedCourse.pdf_url}
                    className="w-full h-full border-0"
                    title={`${selectedCourse.title} - PDF`}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Notes Section */}
          <div className="glass rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <StickyNote className="w-5 h-5 text-primary" />
              <h3 className="font-display text-sm font-semibold text-foreground">Course Notes</h3>
            </div>

            <div className="space-y-3">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Write your notes for this course..."
                className="bg-secondary/50 border-border/60 min-h-[100px]"
              />
              <Button size="sm" onClick={saveNote} disabled={!notes.trim()} className="glow-red">
                <Save className="w-4 h-4 mr-2" /> Save Note
              </Button>
            </div>

            {savedNotes.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-border/30">
                <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Saved Notes</p>
                {savedNotes.map((note: any) => (
                  <div key={note.id} className="bg-secondary/30 rounded-lg p-3 space-y-1">
                    <p className="text-sm text-foreground whitespace-pre-wrap">{note.content}</p>
                    <p className="text-xs text-muted-foreground">{new Date(note.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Celebration Dialog */}
        <Dialog open={celebrationOpen} onOpenChange={setCelebrationOpen}>
          <DialogContent className="bg-card border-border text-center">
            <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-4 py-6">
              <PartyPopper className="w-16 h-16 text-primary mx-auto" />
              <h2 className="font-display text-2xl font-bold text-foreground">🎉 Course Completed!</h2>
              <p className="text-muted-foreground">Amazing work! You've successfully completed <span className="text-primary font-semibold">{selectedCourse.title}</span>.</p>
              <p className="text-sm text-muted-foreground">Keep up the great momentum!</p>
              <Button onClick={() => setCelebrationOpen(false)} className="glow-red">Continue Learning</Button>
            </motion.div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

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
              onClick={() => openCourse(course)}
              className="glass rounded-xl p-6 space-y-4 hover:glow-red-sm transition-shadow cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">{course.title}</h3>
                  {course.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{course.description}</p>}
                </div>
              </div>
              {course.category && <span className="inline-block text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">{course.category}</span>}
              <Progress value={course.progress} className="h-2" />
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{course.progress}% complete</span>
                <div className="flex gap-2">
                  {course.video_url && (
                    <span className="text-xs flex items-center gap-1 text-primary">
                      <Play className="w-3 h-3" /> Video
                    </span>
                  )}
                  {course.pdf_url && (
                    <span className="text-xs flex items-center gap-1 text-muted-foreground">
                      <FileText className="w-3 h-3" /> PDF
                    </span>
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
