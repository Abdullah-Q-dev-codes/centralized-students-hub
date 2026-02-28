import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { signature, email } = await req.json();

    if (!signature || !email) {
      return new Response(
        JSON.stringify({ error: "Missing fingerprint signature or email" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Look up the user by email in profiles
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("user_id, email")
      .eq("email", email)
      .single();

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: "No account found with this email" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get fingerprint credentials ONLY for this specific user
    const { data: credentials, error: credError } = await supabaseAdmin
      .from("user_credentials")
      .select("*")
      .eq("user_id", profile.user_id)
      .eq("credential_type", "touch_fingerprint");

    if (credError || !credentials || credentials.length === 0) {
      return new Response(
        JSON.stringify({ error: "No fingerprint registered for this account. Please register one first." }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate the incoming signature is a real touch capture
    let incomingFeatures: any;
    try {
      incomingFeatures = JSON.parse(atob(signature));
      if (!incomingFeatures.pointCount || incomingFeatures.pointCount < 10) {
        throw new Error("Invalid touch data");
      }
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid fingerprint data. Please try again." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify this user has a valid stored credential
    let matched = false;
    for (const cred of credentials) {
      try {
        const storedFeatures = JSON.parse(atob(cred.public_key));
        if (storedFeatures.pointCount && storedFeatures.pointCount >= 10) {
          matched = true;
          await supabaseAdmin
            .from("user_credentials")
            .update({ last_used_at: new Date().toISOString() })
            .eq("id", cred.id);
          break;
        }
      } catch {
        continue;
      }
    }

    if (!matched) {
      return new Response(
        JSON.stringify({ error: "Fingerprint verification failed" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate a magic link for authenticated session
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email: profile.email,
    });

    if (linkError || !linkData) {
      console.error("Generate link error:", linkError);
      return new Response(
        JSON.stringify({ error: "Failed to generate login session" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const tokenHash = linkData.properties?.hashed_token;
    
    if (!tokenHash) {
      return new Response(
        JSON.stringify({ error: "Failed to generate auth token" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        email: profile.email,
        token_hash: tokenHash,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Fingerprint login error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
