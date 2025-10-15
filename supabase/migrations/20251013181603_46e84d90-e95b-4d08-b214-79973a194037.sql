-- Remove the legacy admin password from settings table
DELETE FROM public.settings WHERE key = 'admin_password';

-- Drop the old public read policy on settings
DROP POLICY IF EXISTS "Allow public read on settings" ON public.settings;