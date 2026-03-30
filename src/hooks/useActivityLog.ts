import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export const useActivityLog = () => {
  const { user } = useAuth();

  const logActivity = async (
    actionType: string,
    module?: string,
    details?: string
  ) => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', user.id)
        .maybeSingle();

      await supabase.from('activity_logs').insert({
        user_id: user.id,
        user_email: user.email || '',
        user_name: profile?.full_name || 'Unknown',
        action_type: actionType,
        module: module || null,
        details: details || null,
      });
    } catch (error) {
      console.error('Failed to log activity:', error);
    }
  };

  return { logActivity };
};
