import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import {
  decodeStoredProfile,
  isTouchTemplate,
  matchesStoredProfile,
  secureEqual,
} from "./fingerprintMatcher.ts";

const jsonResponse = (body: Record<string, unknown>, status: number) => new Response(
  JSON.stringify(body),
  { status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
);

const deniedResponse = () => jsonResponse(
  { error: "Fingerprint not recognized for this account. Re-register it if this is your device." },
  401,
);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

    const body = await req.json().catch(() => null);
    const template = body?.template;
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const deviceToken = typeof body?.device_token === "string" ? body.device_token : "";

    if (!email || email.length > 254 || !/^\S+@\S+\.\S+$/.test(email) ||
        !deviceToken || deviceToken.length > 256 || !isTouchTemplate(template)) {
      return jsonResponse({ error: "Invalid fingerprint request" }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) return jsonResponse({ error: "Service unavailable" }, 503);
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Look up the user by email in profiles
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("user_id, email")
      .eq("email", email)
      .single();

    if (profileError || !profile) {
      return deniedResponse();
    }

    // Get fingerprint credentials ONLY for this specific user
    const { data: credentials, error: credError } = await supabaseAdmin
      .from("user_credentials")
      .select("*")
      .eq("user_id", profile.user_id)
      .eq("credential_type", "touch_fingerprint");

    if (credError || !credentials || credentials.length === 0) {
      return deniedResponse();
    }

    const matchedCredential = credentials.find((credential) => {
      if (!credential.device_token || !secureEqual(credential.device_token, deviceToken)) return false;
      const profile = decodeStoredProfile(credential.public_key);
      return profile ? matchesStoredProfile(template, profile) : false;
    });

    if (!matchedCredential) return deniedResponse();

    await supabaseAdmin
      .from("user_credentials")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", matchedCredential.id);

    const { data: roleRow } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", profile.user_id)
      .maybeSingle();

    // Generate a magic link for authenticated session
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email: profile.email,
    });

    if (linkError || !linkData) {
      console.error("Generate link error:", linkError);
      return jsonResponse({ error: "Failed to generate login session" }, 500);
    }

    const tokenHash = linkData.properties?.hashed_token;
    
    if (!tokenHash) {
      return jsonResponse({ error: "Failed to generate auth token" }, 500);
    }

    return jsonResponse({
      email: profile.email,
      token_hash: tokenHash,
      role: roleRow?.role ?? null,
    }, 200);
  } catch (err) {
    console.error("Fingerprint login error:", err);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
});
