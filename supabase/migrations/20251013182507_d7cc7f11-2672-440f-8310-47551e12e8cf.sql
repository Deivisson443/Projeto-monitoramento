-- Fix: Function search path mutable (set search_path on reset_device_hours)
CREATE OR REPLACE FUNCTION public.reset_device_hours()
RETURNS void
LANGUAGE plpgsql
SET search_path = public
AS $function$
BEGIN
  UPDATE public.devices
  SET hours_used_today = 0,
      last_reset_date = CURRENT_DATE
  WHERE last_reset_date < CURRENT_DATE;
END;
$function$;

-- Clean up redundant RLS policies to remove conflicts
DROP POLICY IF EXISTS "Admins can view devices" ON public.devices;
DROP POLICY IF EXISTS "Admins can view sessions" ON public.sessions;
DROP POLICY IF EXISTS "Admins can view videos" ON public.videos;
-- Remove duplicate public policy on videos (keep 'Anyone can view videos')
DROP POLICY IF EXISTS "Allow public read on videos" ON public.videos;

-- NOTE: We did not change bucket privacy here to avoid breaking clients without confirmation.
