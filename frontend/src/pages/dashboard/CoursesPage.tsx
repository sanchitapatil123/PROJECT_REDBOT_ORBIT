import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { API_BASE } from "@/config";
import axios from "axios";
import { Search, PlayCircle, FileText, Plus, Filter, BookOpen, Monitor, Cpu, Zap } from "lucide-react";

const getYouTubeEmbedUrl = (url: string) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : url;
};

const CoursesPage = () => {
  const { user, role, profile, token } = useAuth();
  const isAdmin = role === "admin";
  const [courses, setCourses] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCourse, setNewCourse] = useState({ title: "", description: "", category: "Software", video_url: "", pdf_url: "" });

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await axios.get(`${API_BASE}/courses`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.length > 0) setCourses(res.data);
      } catch (err) {
        console.error("Failed to fetch courses", err);
      }
    };
    if (token) fetchCourses();
  }, [token]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/courses`, newCourse, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowAddModal(false);
      // refetch courses or push to state
      setCourses([{ ...newCourse, id: Date.now() }, ...courses]);
    } catch (err) {
      console.error(err);
    }
  };

  const categories = ["All", "Software", "Hardware", "Electrical"];
  const categoryIcons: Record<string, any> = {
    Software: Monitor,
    Hardware: Cpu,
    Electrical: Zap,
  };

  const filtered = courses.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(search.toLowerCase());
    const matchesCat = activeCategory === "All" || c.category === activeCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Header & Search Hook */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-foreground tracking-tighter flex items-center gap-3 uppercase">
              <BookOpen className="w-8 h-8 text-red-600" /> Course Catalog
            </h1>
            <p className="text-sm font-bold text-muted-foreground mt-1 uppercase tracking-widest">Enterprise Training & Development Portal</p>
          </div>
          {isAdmin && (
            <button onClick={() => setShowAddModal(true)} className="bg-red-600 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest hover:bg-red-700 transition flex items-center justify-center gap-2 shadow-lg shadow-red-500/20 transform hover:scale-105 active:scale-95">
              <Plus className="w-5 h-5" /> Add Module
            </button>
          )}
        </div>

        <div className="relative w-full group">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground group-focus-within:text-red-500 transition-colors" />
          <input
            type="text"
            placeholder="Search by module name or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-14 pr-6 py-4 bg-background border border-border rounded-2xl outline-none focus:border-red-500/50 focus:ring-4 focus:ring-red-500/10 transition-all font-bold text-foreground shadow-sm"
          />
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-4 no-scrollbar">
          {categories.map(cat => {
            const Icon = categoryIcons[cat];
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-[0.2em] whitespace-nowrap transition-all flex items-center gap-2 border-2 ${activeCategory === cat
                    ? 'bg-red-600 text-white border-red-600 shadow-lg shadow-red-500/20 scale-105'
                    : 'bg-background text-muted-foreground hover:bg-foreground/5 border-border'
                  }`}
              >
                {Icon && <Icon className="w-4 h-4" />}
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((course) => (
            <div key={course.id} className="bg-white border border-border rounded-2xl overflow-hidden flex flex-col group shadow-sm hover:shadow-md transition">
              <div className="w-full relative bg-gray-900 overflow-hidden" style={{ paddingTop: '56.25%' /* 16:9 */ }}>
                {course.video_url && (course.video_url.includes("youtube") || course.video_url.includes("youtu.be")) ? (
                  <iframe
                    className="absolute top-0 left-0 w-full h-full"
                    src={getYouTubeEmbedUrl(course.video_url) || ''}
                    title={`${course.title} Preview`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    sandbox="allow-scripts allow-same-origin allow-presentation allow-forms allow-popups"
                  />
                ) : course.video_url ? (
                  <video className="absolute top-0 left-0 w-full h-full object-cover" controls src={course.video_url} preload="metadata" />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground bg-foreground/5 border-b border-border">
                    <FileText className="w-12 h-12 text-red-500 mb-2 opacity-50" />
                    <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">PDF Document</span>
                  </div>
                )}
                <div className="absolute top-3 right-3 bg-black/60  rounded-full px-2.5 py-1 text-[10px] font-bold text-white uppercase tracking-wider z-10">
                  {course.category}
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <h3 className="text-lg font-bold text-foreground leading-snug mb-2">{course.title}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4 flex-1">{course.description || "No description provided."}</p>
                <div className="pt-4 border-t border-border flex items-center justify-between">
                  {course.video_url && (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-red-600 uppercase tracking-wider">
                      <PlayCircle className="w-4 h-4" /> Video Available
                    </span>
                  )}
                  {course.pdf_url && (
                    <a href={course.pdf_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full hover:bg-blue-100 transition uppercase tracking-wider ml-auto">
                      <FileText className="w-3.5 h-3.5" /> View PDF
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-1 lg:col-span-2 xl:col-span-3 text-center p-12 text-muted-foreground bg-foreground/5 rounded-2xl border border-border border-dashed">
              No courses found matching your criteria.
            </div>
          )}
        </div>
      </div>

      {/* Admin Add Modal */}
      {showAddModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40  p-4">
          <div className="bg-background rounded-2xl shadow-xl w-full max-w-lg p-6 animate-in fade-in zoom-in-95 duration-200 border border-border">
            <h2 className="text-xl font-bold text-foreground mb-4 border-b border-border pb-4">Assign New Course</h2>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-foreground mb-1.5">Course Title</label>
                <input required type="text" value={newCourse.title} onChange={e => setNewCourse({ ...newCourse, title: e.target.value })} className="w-full bg-foreground/5 border border-border rounded-lg outline-none focus:ring-2 focus:ring-red-500 p-2.5 text-foreground placeholder:text-muted-foreground" />
              </div>
              <div>
                <label className="block text-sm font-black text-foreground mb-1.5 uppercase tracking-widest">Target Category</label>
                <select
                  required
                  value={newCourse.category}
                  onChange={e => setNewCourse({ ...newCourse, category: e.target.value })}
                  className="w-full bg-foreground/5 border-2 border-border rounded-xl outline-none focus:border-red-500 p-3 font-bold text-foreground"
                >
                  <option value="Software">Software</option>
                  <option value="Hardware">Hardware</option>
                  <option value="Electrical">Electrical</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-foreground mb-1.5">Video URL (YouTube Embed or direct)</label>
                <input type="url" value={newCourse.video_url} onChange={e => setNewCourse({ ...newCourse, video_url: e.target.value })} className="w-full bg-foreground/5 border border-border rounded-lg outline-none focus:ring-2 focus:ring-red-500 p-2.5 text-foreground placeholder:text-muted-foreground" placeholder="https://www.youtube.com/embed/..." />
              </div>
              <div>
                <label className="block text-sm font-semibold text-foreground mb-1.5">PDF Link</label>
                <input type="url" value={newCourse.pdf_url} onChange={e => setNewCourse({ ...newCourse, pdf_url: e.target.value })} className="w-full bg-foreground/5 border border-border rounded-lg outline-none focus:ring-2 focus:ring-red-500 p-2.5 text-foreground placeholder:text-muted-foreground" placeholder="https://..." />
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-2.5 border border-border font-medium rounded-lg hover:bg-foreground/5 text-foreground">Cancel</button>
                <button type="submit" className="flex-1 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 py-2.5">Add Course</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoursesPage;
