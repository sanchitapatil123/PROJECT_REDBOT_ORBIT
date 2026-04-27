import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

const Events = () => {
  const { user, profile, role, loading } = useAuth();
  const [hubUrl, setHubUrl] = useState<string>("");

  useEffect(() => {
    if (loading) return; // Wait for auth to finish loading
    
    let params = `?t=${Date.now()}`;
    
    // If we have a profile, we bridge the session via both storage and URL params
    if (profile && role && user) {
      console.log(`[EventsModule] Auth Data:`, { user, profile, role });
      const userData = {
        id: user.id, // Using the real numeric/string ID from DB
        full_name: profile.full_name,
        role: role.toLowerCase().includes('admin') ? 'admin' : 'employee'
      };
      sessionStorage.setItem('redbot_user', JSON.stringify(userData));
      
      // Append SSO parameters
      params += `&sso_user=${encodeURIComponent(userData.id)}&sso_name=${encodeURIComponent(userData.full_name)}&sso_role=${encodeURIComponent(userData.role)}`;
    } else {
      console.warn("[EventsModule] SSO Bridge Failed - Missing Data:", { 
        profile: !!profile, 
        role: !!role, 
        user: !!user,
        loading,
        tokenExists: !!localStorage.getItem("redbot_token")
      });
    }
    
    // Set the hub URL
    setHubUrl(`/events-hub/index.html${params}`);
  }, [profile, role, loading, user]);

  if (!hubUrl) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-black">
        <div className="text-red-600 font-black animate-pulse uppercase tracking-[0.4em]">
          Initializing Tactical Hub...
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[calc(100vh-120px)] rounded-[2rem] overflow-hidden border border-white/5 shadow-2xl relative bg-black">
      {/* Background Pulse */}
      <div className="absolute inset-0 bg-red-600/5 animate-pulse pointer-events-none" />
      
      <iframe 
        src={hubUrl} 
        className="w-full h-full min-h-[calc(100vh-120px)] border-none relative z-10"
        title="RedBot Events Hub"
        allow="camera;microphone"
      />
    </div>
  );
};

export default Events;
