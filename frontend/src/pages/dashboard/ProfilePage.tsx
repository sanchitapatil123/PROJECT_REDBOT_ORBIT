import { useAuth } from "@/hooks/useAuth";
import { motion } from "framer-motion";
import { 
  User, Mail, Briefcase, Calendar, MapPin, 
  Edit3, Phone, Globe, Linkedin, Twitter, 
  Github, Award, Target, Zap 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";

const ProfilePage = () => {
  const { user, profile, token, refreshProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    full_name: profile?.full_name || "",
    job_title: profile?.job_title || "",
    department: profile?.department || "",
    location: profile?.location || "",
    phone: profile?.phone || "",
    bio: profile?.bio || "",
    banner_url: profile?.banner_url || "",
    avatar_url: profile?.avatar_url || ""
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const handleSave = async () => {
    try {
      await axios.put("http://localhost:5000/api/users/me", formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Profile updated successfully");
      setIsEditing(false);
      if (refreshProfile) refreshProfile();
    } catch (err) {
      toast.error("Failed to update profile");
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'banner') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadData = new FormData();
    uploadData.append('file', file);

    try {
      const res = await axios.post("http://localhost:5000/api/upload", uploadData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}` 
        }
      });
      
      const newUrl = res.data.url;
      setFormData(prev => ({ ...prev, [type === 'avatar' ? 'avatar_url' : 'banner_url']: newUrl }));
      toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} uploaded centrally`);
    } catch (err) {
      toast.error(`Failed to upload ${type}`);
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      return toast.error("New passwords do not match");
    }
    try {
      await axios.post("http://localhost:5000/api/auth/update-password", passwordData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Password updated successfully");
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error("Failed to update password. Verify current password.");
    }
  };

  return (
    <div className="w-full space-y-8 pb-12 font-outfit animate-in fade-in duration-700 flex-1">
      {/* Banner & Avatar Section */}
      <div className="relative group">
        <div 
          className="h-64 md:h-80 rounded-[2.5rem] overflow-hidden shadow-2xl relative border-4 border-white/10"
          style={{ 
            background: profile?.banner_url 
              ? `url(${profile.banner_url}) center/cover no-repeat` 
              : 'linear-gradient(135deg, #1a1a1a 0%, #ef4444 100%)' 
          }}
        >
          {/* Overlay Pattern */}
          <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
          
          {/* Glass Overlay for Editing */}
          {isEditing && (
             <div className="absolute inset-0 bg-black/40  flex flex-col items-center justify-center transition-all gap-4">
                <div className="bg-white/10 p-4 rounded-2xl border border-white/20 ">
                   <p className="text-white text-xs font-bold uppercase tracking-widest mb-2 text-center">Banner Source</p>
                   <div className="flex flex-col gap-2">
                     <input 
                        type="text" 
                        value={formData.banner_url} 
                        onChange={e => setFormData({...formData, banner_url: e.target.value})}
                        placeholder="Paste image URL here..."
                        className="bg-black/40 border-white/10 text-white rounded-lg px-4 py-2 text-[10px] w-64 focus:ring-primary outline-none"
                     />
                     <div className="flex items-center gap-2">
                        <div className="flex-1 h-px bg-white/20" />
                        <span className="text-[8px] font-black text-white/40 uppercase">OR</span>
                        <div className="flex-1 h-px bg-white/20" />
                     </div>
                     <label className="w-full h-10 rounded-lg bg-red-600 hover:bg-red-700 text-white flex items-center justify-center gap-2 cursor-pointer transition-colors text-[10px] font-black uppercase">
                        <Globe className="w-3.5 h-3.5" /> Upload File
                        <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'banner')} />
                     </label>
                   </div>
                </div>
             </div>
          )}

          <div className="absolute bottom-6 right-6">
            <Button 
                variant="secondary" 
                onClick={() => setIsEditing(!isEditing)}
                className="rounded-2xl font-bold text-xs uppercase tracking-widest shadow-xl border-white/20  bg-white/10 hover:bg-white/20 text-white"
            >
              <Edit3 className="w-3.5 h-3.5 mr-2" /> {isEditing ? "Exit Edit Mode" : "Edit Profile"}
            </Button>
          </div>
        </div>

        {/* Centered Profile Picture */}
        <div className="absolute left-1/2 -bottom-20 -translate-x-1/2 flex flex-col items-center">
          <div className="relative group">
            <div className="w-40 h-40 rounded-[2.5rem] border-8 border-background bg-gradient-to-br from-red-500 to-red-700 shadow-2xl flex items-center justify-center overflow-hidden transition-transform group-hover:scale-[1.02]">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-white text-5xl font-black">{profile?.full_name?.charAt(0) || "U"}</span>
              )}
              {isEditing && (
                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center p-4 gap-2">
                   <label className="w-full h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center gap-2 cursor-pointer transition-colors text-[9px] font-black uppercase border border-white/20">
                      <Edit3 className="w-3 h-3" /> Select
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'avatar')} />
                   </label>
                   <input 
                    type="text"
                    value={formData.avatar_url}
                    onChange={e => setFormData({...formData, avatar_url: e.target.value})}
                    placeholder="URL..."
                    className="w-full text-[9px] bg-black/40 text-white border-white/10 rounded-lg p-2 outline-none"
                   />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Profile Header Info (Centered Below Avatar) */}
      <div className="pt-24 text-center space-y-4">
        <div className="space-y-1">
          {isEditing ? (
            <input 
              value={formData.full_name} 
              onChange={e => setFormData({...formData, full_name: e.target.value})}
              className="text-4xl font-black text-center bg-transparent border-b-2 border-primary focus:outline-none w-full max-w-md mx-auto"
            />
          ) : (
            <h1 className="text-4xl font-black text-foreground tracking-tighter uppercase">{profile?.full_name || "Enterprise User"}</h1>
          )}
          <div className="flex items-center justify-center gap-2">
            {isEditing ? (
              <input 
                value={formData.job_title} 
                onChange={e => setFormData({...formData, job_title: e.target.value})}
                placeholder="Job Title"
                className="text-sm font-bold text-center bg-transparent border-b border-primary/30 text-primary w-48 focus:outline-none"
              />
            ) : (
              <p className="text-sm font-bold text-primary uppercase tracking-[0.2em]">{profile?.job_title || "RedBot Orbit Associate"}</p>
            )}
            <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{profile?.department || "General"} Operations</p>
          </div>
        </div>

        {isEditing ? (
          <textarea 
            value={formData.bio} 
            onChange={e => setFormData({...formData, bio: e.target.value})}
            placeholder="Write a short professional bio..."
            className="text-sm text-center bg-transparent border border-white/10 rounded-2xl p-4 w-full max-w-xl mx-auto focus:ring-primary h-24"
          />
        ) : (
          <p className="text-sm text-muted-foreground max-w-xl mx-auto  leading-relaxed">
            "{profile?.bio || "Empowering the future of technology through automation and innovation at RedBot Innovations."}"
          </p>
        )}

        {isEditing && (
          <div className="flex justify-center pt-4">
            <Button onClick={handleSave} className="glow-red px-8 py-6 rounded-2xl font-bold uppercase tracking-widest">
              Save Profile Changes
            </Button>
          </div>
        )}
      </div>

      {/* Information Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
        {/* Contact Info */}
        <div className="bg-white border-gray-200 border p-8 rounded-[2rem] border border-white/10 shadow-sm space-y-6 relative overflow-hidden group">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-all" />
          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground flex items-center gap-2">
            <User className="w-3 h-3" /> Core Information
          </h3>
          <div className="space-y-4">
            <div className="flex items-center gap-4 group/item">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-primary group-hover/item:scale-110 transition-transform"><Mail className="w-5 h-5" /></div>
              <div><p className="text-[9px] font-bold uppercase text-muted-foreground tracking-tighter">Official Email</p><p className="text-sm font-black">{user?.email}</p></div>
            </div>
            <div className="flex items-center gap-4 group/item">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-primary group-hover/item:scale-110 transition-transform"><Phone className="w-5 h-5" /></div>
              <div>
                <p className="text-[9px] font-bold uppercase text-muted-foreground tracking-tighter">Phone Number</p>
                {isEditing ? (
                  <input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="text-xs bg-transparent border-b border-primary/20 w-full focus:outline-none" />
                ) : (
                  <p className="text-sm font-black">{profile?.phone || "+91 (555) 0123"}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4 group/item">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-primary group-hover/item:scale-110 transition-transform"><Calendar className="w-5 h-5" /></div>
              <div><p className="text-[9px] font-bold uppercase text-muted-foreground tracking-tighter">Member Since</p><p className="text-sm font-black">2024 (Foundation Era)</p></div>
            </div>
          </div>
        </div>

        {/* Work Details */}
        <div className="bg-white border-gray-200 border p-8 rounded-[2rem] border border-white/10 shadow-sm space-y-6 relative overflow-hidden group">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-all" />
          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground flex items-center gap-2">
            <Briefcase className="w-3 h-3" /> Workplace Dynamics
          </h3>
          <div className="space-y-4">
            <div className="flex items-center gap-4 group/item">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-primary group-hover/item:scale-110 transition-transform"><MapPin className="w-5 h-5" /></div>
              <div>
                <p className="text-[9px] font-bold uppercase text-muted-foreground tracking-tighter">Base Deployment</p>
                {isEditing ? (
                  <input value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="text-xs bg-transparent border-b border-primary/20 w-full focus:outline-none" />
                ) : (
                  <p className="text-sm font-black">{profile?.location || "RedBot Pune HQ"}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4 group/item">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-primary group-hover/item:scale-110 transition-transform"><Award className="w-5 h-5" /></div>
              <div><p className="text-[9px] font-bold uppercase text-muted-foreground tracking-tighter">Current Tenure</p><p className="text-sm font-black">Primary Vanguard</p></div>
            </div>
            <div className="flex items-center gap-4 group/item">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-primary group-hover/item:scale-110 transition-transform"><Target className="w-5 h-5" /></div>
              <div><p className="text-[9px] font-bold uppercase text-muted-foreground tracking-tighter">Assigned Projects</p><p className="text-sm font-black">Orbit Core Implementation</p></div>
            </div>
          </div>
        </div>

        {/* Performance Stats */}
        <div className="bg-white border-gray-200 border p-8 rounded-[2rem] border border-white/10 shadow-sm space-y-6 relative overflow-hidden group">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-all" />
          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground flex items-center gap-2">
            <Zap className="w-3 h-3" /> Security & Credentials
          </h3>
          <div className="space-y-4">
             <input 
                type="password" 
                placeholder="Current Password" 
                value={passwordData.currentPassword}
                onChange={e => setPasswordData({...passwordData, currentPassword: e.target.value})}
                className="w-full text-[11px] bg-white/5 border border-white/10 rounded-xl px-4 py-3 font-bold text-foreground focus:ring-primary"
             />
             <input 
                type="password" 
                placeholder="New Password" 
                value={passwordData.newPassword}
                onChange={e => setPasswordData({...passwordData, newPassword: e.target.value})}
                className="w-full text-[11px] bg-white/5 border border-white/10 rounded-xl px-4 py-3 font-bold text-foreground focus:ring-primary"
             />
             <input 
                type="password" 
                placeholder="Confirm New Password" 
                value={passwordData.confirmPassword}
                onChange={e => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                className="w-full text-[11px] bg-white/5 border border-white/10 rounded-xl px-4 py-3 font-bold text-foreground focus:ring-primary"
             />
             <Button 
                onClick={handleChangePassword}
                className="w-full h-11 bg-primary text-white rounded-xl font-black uppercase tracking-widest text-[10px] glow-red-sm"
             >
                Update Secure Access
             </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
