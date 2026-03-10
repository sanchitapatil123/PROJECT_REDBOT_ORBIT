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
import { BookOpen, Trash2, Plus, Play, FileText, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const AssignCourses = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ title: "", description: "", video_url: "", pdf_url: "", category: "", target_role: "all" });
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchCourses = async () => {
    const { data } = await supabase.from("courses").select("*").order("created_at", { ascending: false });
    setCourses(data || []);
  };

  useEffect(() => { fetchCourses(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title) return;
    setLoading(true);

    const targetRoles = form.target_role === "all"
      ? ["junior", "senior", "intern"] as const
      : [form.target_role] as ("junior" | "senior" | "intern")[];

    const { error } = await supabase.from("courses").insert([{
      title: form.title,
      description: form.description || null,
      video_url: form.video_url || null,
      pdf_url: form.pdf_url || null,
      category: form.category || null,
      created_by: user?.id,
      target_roles: targetRoles as ("junior" | "senior" | "intern" | "admin")[],
    }]);

    if (!error) {
      // Notify target users
      const { data: targetUsers } = await supabase.from("user_roles").select("user_id, role");
      const notifyUsers = (targetUsers || []).filter((u: any) =>
        form.target_role === "all" ? ["junior", "senior", "intern"].includes(u.role) : u.role === form.target_role
      );

      if (notifyUsers.length > 0) {
        await supabase.from("notifications").insert(
          notifyUsers.map((u: any) => ({
            user_id: u.user_id,
            title: "New Course Available",
            message: `A new course has been added: "${form.title}"`,
            type: "course",
          }))
        );
      }

      toast({ title: "✅ Course added!", description: `Notified ${notifyUsers.length} employees.` });
      setForm({ title: "", description: "", video_url: "", pdf_url: "", category: "", target_role: "all" });
      fetchCourses();
    } else {
      toast({ title: "Error adding course", description: error.message, variant: "destructive" });
    }
    setLoading(false);
  };

  const deleteCourse = async (id: string) => {
    await supabase.from("courses").delete().eq("id", id);
    setCourses(prev => prev.filter(c => c.id !== id));
    toast({ title: "Course deleted" });
  };

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold text-foreground">
        Assign Courses
      </motion.h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Add Course Form */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-6 chart-shadow">
          <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4 text-primary" /> Add New Course
          </h3>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label className="text-foreground">Course Title</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="bg-secondary/50 border-border/60 mt-1" placeholder="Enter course title..." />
            </div>
            <div>
              <Label className="text-foreground">Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary/50 border-border/60 mt-1" placeholder="Course description..." rows={3} />
            </div>
            <div>
              <Label className="text-foreground">Video URL (embed link)</Label>
              <Input value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} placeholder="https://www.youtube.com/embed/..." className="bg-secondary/50 border-border/60 mt-1" />
            </div>
            <div>
              <Label className="text-foreground">PDF / Material URL</Label>
              <Input value={form.pdf_url} onChange={(e) => setForm({ ...form, pdf_url: e.target.value })} placeholder="https://drive.google.com/..." className="bg-secondary/50 border-border/60 mt-1" />
            </div>
            <div>
              <Label className="text-foreground">Category</Label>
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g., Machine Vision, PLC" className="bg-secondary/50 border-border/60 mt-1" />
            </div>
            <div>
              <Label className="text-foreground">Target Role</Label>
              <Select value={form.target_role} onValueChange={(v) => setForm({ ...form, target_role: v })}>
                <SelectTrigger className="bg-secondary/50 border-border/60 mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Employees</SelectItem>
                  <SelectItem value="junior">Junior Employee</SelectItem>
                  <SelectItem value="senior">Senior Employee</SelectItem>
                  <SelectItem value="intern">Intern</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full glow-red btn-glow" disabled={loading || !form.title}>
              {loading ? "Adding..." : "Add Course"}
            </Button>
          </form>
        </motion.div>

        {/* Existing Courses */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-xl p-6 chart-shadow">
          <h3 className="text-sm font-semibold text-foreground mb-4">Existing Courses ({courses.length})</h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {courses.map(course => (
              <motion.div
                key={course.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-secondary/30 rounded-lg p-4 hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{course.title}</p>
                      {course.category && <Badge variant="outline" className="text-xs mt-1">{course.category}</Badge>}
                      <div className="flex flex-wrap gap-2 mt-2">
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
                        {course.target_roles && (
                          <span className="text-xs flex items-center gap-1 text-muted-foreground">
                            <Users className="w-3 h-3" /> {(course.target_roles as string[]).join(", ")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => deleteCourse(course.id)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </motion.div>
            ))}
            {courses.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No courses yet.</p>}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AssignCourses;
