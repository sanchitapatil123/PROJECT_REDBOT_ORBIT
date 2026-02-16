import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Trash2 } from "lucide-react";

const AssignCourses = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ title: "", description: "", video_url: "", pdf_url: "", category: "", target_role: "junior" });
  const [courses, setCourses] = useState<any[]>([]);

  useEffect(() => {
    supabase.from("courses").select("*").order("created_at", { ascending: false }).then(({ data }) => setCourses(data || []));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetRoles = form.target_role === "all" ? ["junior", "senior", "intern"] as const : [form.target_role] as ("junior" | "senior" | "intern")[];
    const { error } = await supabase.from("courses").insert([{
      title: form.title,
      description: form.description,
      video_url: form.video_url || null,
      pdf_url: form.pdf_url || null,
      category: form.category || null,
      created_by: user?.id,
      target_roles: targetRoles as ("junior" | "senior" | "intern" | "admin")[],
    }]);
    if (!error) {
      toast({ title: "Course added!" });
      setForm({ title: "", description: "", video_url: "", pdf_url: "", category: "", target_role: "junior" });
      const { data } = await supabase.from("courses").select("*").order("created_at", { ascending: false });
      setCourses(data || []);
    }
  };

  const deleteCourse = async (id: string) => {
    await supabase.from("courses").delete().eq("id", id);
    setCourses(prev => prev.filter(c => c.id !== id));
    toast({ title: "Course deleted" });
  };

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Assign Courses</motion.h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-6">
          <h3 className="font-display text-sm font-semibold text-foreground mb-4">Add New Course</h3>
          <form onSubmit={submit} className="space-y-4">
            <div><Label>Course Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="bg-secondary/50 border-border/60" /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary/50 border-border/60" /></div>
            <div><Label>Video URL (embed link)</Label><Input value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} placeholder="https://www.youtube.com/embed/..." className="bg-secondary/50 border-border/60" /></div>
            <div><Label>PDF / Material URL</Label><Input value={form.pdf_url} onChange={(e) => setForm({ ...form, pdf_url: e.target.value })} placeholder="https://drive.google.com/... or OneDrive link" className="bg-secondary/50 border-border/60" /></div>
            <div><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g., Machine Vision, PLC" className="bg-secondary/50 border-border/60" /></div>
            <div>
              <Label>Target Role</Label>
              <Select value={form.target_role} onValueChange={(v) => setForm({ ...form, target_role: v })}>
                <SelectTrigger className="bg-secondary/50 border-border/60"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Employees</SelectItem>
                  <SelectItem value="junior">Junior</SelectItem>
                  <SelectItem value="senior">Senior</SelectItem>
                  <SelectItem value="intern">Intern</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full glow-red">Add Course</Button>
          </form>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-xl p-6">
          <h3 className="font-display text-sm font-semibold text-foreground mb-4">Existing Courses ({courses.length})</h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {courses.map(course => (
              <div key={course.id} className="bg-secondary/30 rounded-lg p-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 flex-1">
                  <BookOpen className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{course.title}</p>
                    <p className="text-xs text-muted-foreground">{course.category || "No category"}</p>
                    <div className="flex gap-2 mt-1">
                      {course.video_url && <span className="text-xs text-primary">🎥 Video</span>}
                      {course.pdf_url && <span className="text-xs text-muted-foreground">📄 PDF</span>}
                    </div>
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => deleteCourse(course.id)} className="text-destructive hover:text-destructive">
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}
            {courses.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No courses yet.</p>}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AssignCourses;
