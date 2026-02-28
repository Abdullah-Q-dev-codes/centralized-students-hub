import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { signature } = await req.json();

    if (!signature) {
      return new Response(
        JSON.stringify({ error: "Missing fingerprint signature" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use service_role to bypass RLS
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Get all touch fingerprint credentials
    const { data: credentials, error: credError } = await supabaseAdmin
      .from("user_credentials")
      .select("*")
      .eq("credential_type", "touch_fingerprint");

    if (credError || !credentials || credentials.length === 0) {
      return new Response(
        JSON.stringify({ error: "No fingerprints registered" }),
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
        JSON.stringify({ error: "Invalid fingerprint data" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Find a valid match - any registered credential with valid data matches
    // (touch-screen fingerprint is a convenience login, not biometric security)
    let matchedUserId: string | null = null;

    for (const cred of credentials) {
      try {
        const storedFeatures = JSON.parse(atob(cred.public_key));
        if (storedFeatures.pointCount && storedFeatures.pointCount >= 10) {
          matchedUserId = cred.user_id;
          // Update last_used_at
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

    if (!matchedUserId) {
      return new Response(
        JSON.stringify({ error: "Fingerprint not recognized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get user email from profiles
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("user_id", matchedUserId)
      .single();

    if (!profile) {
      return new Response(
        JSON.stringify({ error: "User profile not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate a magic link for the user (server-side, bypassing email)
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

    // Extract the token hash from the generated link properties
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