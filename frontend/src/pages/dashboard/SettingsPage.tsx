import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { useTheme } from "next-themes";
import { Settings, User, Briefcase, Shield, Bell, Clock, CalendarDays, Lock, Save, Plus, Trash2, Palette, Sun, Moon, Monitor } from "lucide-react";
import { toast } from "sonner";

const categories = [
  { id: "general", label: "General Settings", icon: Settings },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "profile", label: "Profile Settings", icon: User },
  { id: "departments", label: "Department Mgmt", icon: Briefcase, adminOnly: true },
  { id: "roles", label: "Role & Permissions", icon: Shield, adminOnly: true },
  { id: "notifications", label: "Notification Settings", icon: Bell },
  { id: "attendance", label: "Attendance Settings", icon: Clock, adminOnly: true },
  { id: "calendar", label: "Calendar Settings", icon: CalendarDays, adminOnly: true },
  { id: "security", label: "Security Settings", icon: Lock },
];

const SettingsPage = () => {
  const { token, user, role, profile } = useAuth();
  const isAdmin = role === "admin";
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState("profile");
  const [departments, setDepartments] = useState<any[]>([]);
  const [newDept, setNewDept] = useState({ name: "", description: "" });

  const fetchDepartments = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/settings/departments", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDepartments(res.data);
    } catch(err) { console.error(err); }
  };

  useEffect(() => {
    if (isAdmin && activeTab === "departments") fetchDepartments();
  }, [activeTab, isAdmin, token]);

  const addDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDept.name) return;
    try {
      await axios.post("http://localhost:5000/api/settings/departments", newDept, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Department added successfully");
      setNewDept({ name: "", description: "" });
      fetchDepartments();
    } catch(err) { toast.error("Failed to add department"); }
  };

  const deleteDepartment = async (id: string) => {
    if(!window.confirm("Delete this department?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/settings/departments/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Department deleted");
      fetchDepartments();
    } catch(err) { toast.error("Failed to delete department"); }
  };

  const visibleCategories = categories.filter(c => !c.adminOnly || isAdmin);

  return (
    <div className="flex-1 flex flex-col lg:flex-row gap-6">
      {/* Sidebar Nav */}
      <div className="w-full lg:w-64 flex flex-col gap-2 shrink-0">
        <h2 className="text-xl font-bold text-foreground mb-2 px-2">Settings</h2>
        <div className="flex-1 overflow-y-auto space-y-1">
          {visibleCategories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveTab(cat.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-l-4 transition-all duration-200 text-sm font-medium ${
                activeTab === cat.id 
                  ? "bg-red-50 dark:bg-red-900/10 text-red-700 dark:text-red-400 border-red-600 shadow-sm"
                  : "bg-transparent text-foreground/70 border-transparent hover:bg-foreground/5 font-semibold"
              }`}
            >
              <cat.icon className={`w-5 h-5 ${activeTab === cat.id ? "text-red-600 dark:text-red-500" : "text-foreground/40"}`} />
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Panel Content */}
      <div className="flex-1 bg-white rounded-2xl overflow-hidden shadow-sm flex flex-col">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="text-xl font-black text-foreground">{visibleCategories.find(c => c.id === activeTab)?.label}</h3>
            <p className="text-sm font-bold text-muted-foreground mt-1 uppercase tracking-widest text-[10px]">Manage configuration and preferences.</p>
          </div>
          <button className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition shadow-sm">
            <Save className="w-4 h-4" /> Save Changes
          </button>
        </div>
        
        <div className="flex-1 p-6 overflow-y-auto w-full">
          {activeTab === "appearance" && (
            <div className="max-w-3xl space-y-8">
              <div>
                <h4 className="text-sm font-bold text-foreground mb-4 uppercase tracking-widest">Theme Preference</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <button 
                    onClick={() => setTheme('light')}
                    className={`flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all ${theme === 'light' ? 'border-red-600 bg-red-600/5' : 'border-border bg-background hover:border-red-600/30'}`}
                  >
                    <Sun className={`w-8 h-8 ${theme === 'light' ? 'text-red-600' : 'text-foreground/40'}`} />
                    <span className={`font-black text-sm uppercase tracking-wider ${theme === 'light' ? 'text-red-600' : 'text-foreground'}`}>Light Mode</span>
                  </button>
                  <button 
                    onClick={() => setTheme('dark')}
                    className={`flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all ${theme === 'dark' ? 'border-red-600 bg-red-600/5' : 'border-border bg-background hover:border-red-600/30'}`}
                  >
                    <Moon className={`w-8 h-8 ${theme === 'dark' ? 'text-red-600' : 'text-foreground/40'}`} />
                    <span className={`font-black text-sm uppercase tracking-wider ${theme === 'dark' ? 'text-red-600' : 'text-foreground'}`}>Dark Mode</span>
                  </button>
                  <button 
                    onClick={() => setTheme('system')}
                    className={`flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all ${theme === 'system' ? 'border-red-600 bg-red-600/5' : 'border-border bg-background hover:border-red-600/30'}`}
                  >
                    <Monitor className={`w-8 h-8 ${theme === 'system' ? 'text-red-600' : 'text-foreground/40'}`} />
                    <span className={`font-black text-sm uppercase tracking-wider ${theme === 'system' ? 'text-red-600' : 'text-foreground'}`}>System Default</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "profile" && (
            <div className="max-w-xl space-y-6">
              <div className="flex items-center gap-6 pb-6 border-b border-border">
                <div className="w-24 h-24 rounded-full bg-red-600/10 flex items-center justify-center border-4 border-background shadow-md text-3xl font-black text-red-600">
                  {profile?.full_name?.charAt(0) || "U"}
                </div>
                <div>
                  <button className="px-4 py-2 bg-background border border-border rounded-lg text-sm font-black text-foreground hover:bg-foreground/5 shadow-sm transition uppercase tracking-widest text-[10px]">Change Avatar</button>
                  <p className="text-xs font-bold text-muted-foreground mt-2">JPG, GIF or PNG. Max size 2MB.</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="col-span-2">
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-2">Full Name</label>
                  <input type="text" defaultValue={profile?.full_name} className="w-full border-border rounded-lg bg-background focus:ring-2 focus:ring-red-600 focus:border-red-600 shadow-inner px-4 py-2.5 transition text-foreground" />
                </div>
                <div className="col-span-2 md:col-span-1">
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-2">Email Address</label>
                  <input type="email" defaultValue={user?.email || "user@redbotorbit.com"} className="w-full border-border rounded-lg bg-background focus:ring-2 focus:ring-red-600 shadow-inner px-4 py-2.5 transition text-foreground" readOnly />
                </div>
                <div className="col-span-2 md:col-span-1">
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-2">Phone Number</label>
                  <input type="tel" placeholder="+1 (555) 000-0000" className="w-full border-border rounded-lg bg-background focus:ring-2 focus:ring-red-600 shadow-inner px-4 py-2.5 transition text-foreground" />
                </div>
              </div>
            </div>
          )}

          {activeTab === "departments" && isAdmin && (
            <div className="space-y-6">
              <form onSubmit={addDepartment} className="bg-foreground/5 p-5 rounded-xl border border-border flex flex-col md:flex-row gap-4 items-end">
                <div className="flex-1 w-full">
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-2">Department Name</label>
                  <input type="text" value={newDept.name} onChange={e=>setNewDept({...newDept, name: e.target.value})} className="w-full border-border bg-background text-foreground rounded-lg px-4 py-2.5 focus:ring-red-600" required placeholder="e.g. Engineering" />
                </div>
                <div className="flex-1 w-full">
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-2">Description</label>
                  <input type="text" value={newDept.description} onChange={e=>setNewDept({...newDept, description: e.target.value})} className="w-full border-border bg-background text-foreground rounded-lg px-4 py-2.5 focus:ring-red-600" placeholder="Brief details" />
                </div>
                <button type="submit" className="px-5 py-2.5 bg-foreground text-background font-black uppercase tracking-widest text-[10px] rounded-lg hover:opacity-90 transition flex items-center gap-2 shadow-sm w-full md:w-auto justify-center">
                  <Plus className="w-4 h-4" /> Add
                </button>
              </form>

              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                <table className="w-full text-left">
                  <thead className="bg-foreground/5 border-b border-border text-xs font-black text-gray-400 uppercase">
                    <tr>
                      <th className="px-6 py-4 tracking-wider">Department</th>
                      <th className="px-6 py-4 tracking-wider">Manager</th>
                      <th className="px-6 py-4 tracking-wider">Status</th>
                      <th className="px-6 py-4 tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {departments.map((dept) => (
                      <tr key={dept.id} className="hover:bg-foreground/5 transition border-b border-border/50">
                        <td className="px-6 py-4 font-semibold text-foreground">
                          {dept.name}
                          <p className="text-xs text-gray-500 font-normal mt-0.5">{dept.description}</p>
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">{dept.manager_name || "Unassigned"}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${dept.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                            {dept.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button onClick={() => deleteDepartment(dept.id)} className="text-gray-400 hover:text-red-600 transition p-1.5 rounded bg-transparent hover:bg-red-50">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {departments.length === 0 && (
                      <tr><td colSpan={4} className="p-8 text-center text-gray-400">No departments configured</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "general" && (
            <div className="max-w-xl space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-2">Application Name</label>
                  <input type="text" defaultValue="RedBot Orbit" className="w-full border-gray-200 rounded-lg px-4 py-2.5 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-red-500 shadow-inner transition" />
                </div>
                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-xl bg-gray-50">
                  <div>
                    <h4 className="font-bold text-foreground">Dark Mode / Theme Settings</h4>
                    <p className="text-sm text-muted-foreground">Toggle between dark and light corporate themes.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" checked={theme === "dark"} onChange={(e) => setTheme(e.target.checked ? "dark" : "light")} />
                    <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600 shadow-inner"></div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === "roles" && isAdmin && (
            <div className="space-y-6">
              <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex items-start gap-3">
                <Shield className="w-5 h-5 text-red-600 mt-0.5" />
                <div>
                  <h4 className="font-bold text-red-900 text-sm">Role Based Access Control</h4>
                  <p className="text-xs text-red-700 font-medium">Define what each employee level can see and do within the platform.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {['Intern', 'Junior', 'Senior', 'Admin'].map(roleName => (
                  <div key={roleName} className="bg-white border-gray-200 border p-5 rounded-2xl border border-sidebar-border shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-bold text-foreground">{roleName} Permissions</h4>
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                        <Lock className="w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                    <div className="space-y-3">
                      {[
                        { id: 'view_tasks', label: 'View Tasks' },
                        { id: 'edit_tasks', label: 'Create/Edit Tasks' },
                        { id: 'view_attendance', label: 'View Own Attendance' },
                        { id: 'admin_attendance', label: 'Approve Leaves (Admin)', admin: true },
                        { id: 'manage_users', label: 'Manage All Users', admin: true },
                      ].filter(p => !p.admin || roleName === 'Admin').map(perm => (
                        <div key={perm.id} className="flex items-center justify-between">
                          <span className="text-sm font-medium text-muted-foreground">{perm.label}</span>
                          <div className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" className="sr-only peer" defaultChecked={roleName === 'Admin' || !perm.admin} />
                            <div className="w-8 h-4 bg-gray-200 rounded-full peer peer-checked:bg-red-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:after:translate-x-4"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="max-w-xl space-y-6">
              <div className="space-y-4">
                {[
                  { label: "Email Notifications", desc: "Receive daily task summaries via email." },
                  { label: "Push Notifications", desc: "Real-time alerts for messages and updates." },
                  { label: "Leave Approval Alerts", desc: "Get notified when your leave status changes." }
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl bg-gray-50/50">
                    <div>
                      <h4 className="font-bold text-foreground text-sm">{item.label}</h4>
                      <p className="text-xs text-muted-foreground font-medium">{item.desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-10 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-red-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
