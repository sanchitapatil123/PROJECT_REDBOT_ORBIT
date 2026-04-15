import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const users = [
    { email: "junior@redbot.com", password: "RedBot@Junior1", role: "junior", name: "Alex Junior" },
    { email: "senior@redbot.com", password: "RedBot@Senior1", role: "senior", name: "Sam Senior" },
    { email: "intern@redbot.com", password: "RedBot@Intern1", role: "intern", name: "Jordan Intern" },
    { email: "admin@redbot.com", password: "RedBot@Admin1", role: "admin", name: "Admin Boss" },
  ];

  const results = [];
  for (const u of users) {
    // Check if user exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const existing = existingUsers?.users?.find((eu: any) => eu.email === u.email);
    
    let userId: string;
    if (existing) {
      userId = existing.id;
      results.push({ email: u.email, status: "already exists", id: userId });
    } else {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: u.email,
        password: u.password,
        email_confirm: true,
        user_metadata: { full_name: u.name },
      });
      if (error) { results.push({ email: u.email, error: error.message }); continue; }
      userId = data.user.id;
      results.push({ email: u.email, status: "created", id: userId });
    }

    // Update profile name
    await supabaseAdmin.from("profiles").upsert({ user_id: userId, full_name: u.name }, { onConflict: "user_id" });
    
    // Assign role
    await supabaseAdmin.from("user_roles").upsert({ user_id: userId, role: u.role }, { onConflict: "user_id,role" });
  }

  return new Response(JSON.stringify({ results }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
});
