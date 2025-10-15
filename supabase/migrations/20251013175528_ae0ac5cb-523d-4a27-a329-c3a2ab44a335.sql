-- Atualiza políticas para diferenciar entre admin (leitura) e super_admin (escrita)

-- VIDEOS: Apenas super_admin pode modificar
DROP POLICY IF EXISTS "Only admins can delete videos" ON public.videos;
DROP POLICY IF EXISTS "Only admins can insert videos" ON public.videos;
DROP POLICY IF EXISTS "Only admins can update videos" ON public.videos;

CREATE POLICY "Only super admins can delete videos" 
ON public.videos FOR DELETE
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Only super admins can insert videos" 
ON public.videos FOR INSERT
WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Only super admins can update videos" 
ON public.videos FOR UPDATE
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- DEVICES: Apenas super_admin pode modificar
DROP POLICY IF EXISTS "Only admins can delete devices" ON public.devices;
DROP POLICY IF EXISTS "Only admins can update devices" ON public.devices;

CREATE POLICY "Only super admins can delete devices" 
ON public.devices FOR DELETE
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Only super admins can update devices" 
ON public.devices FOR UPDATE
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- SESSIONS: Apenas super_admin pode modificar
DROP POLICY IF EXISTS "Only admins can delete sessions" ON public.sessions;
DROP POLICY IF EXISTS "Only admins can update sessions" ON public.sessions;

CREATE POLICY "Only super admins can delete sessions" 
ON public.sessions FOR DELETE
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Only super admins can update sessions" 
ON public.sessions FOR UPDATE
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- SETTINGS: Apenas super_admin pode modificar
DROP POLICY IF EXISTS "Only admins can update settings" ON public.settings;

CREATE POLICY "Only super admins can update settings" 
ON public.settings FOR UPDATE
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Admins podem visualizar tudo, mas não podem modificar
CREATE POLICY "Admins can view videos" 
ON public.videos FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Admins can view devices" 
ON public.devices FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Admins can view sessions" 
ON public.sessions FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Admins can view settings" 
ON public.settings FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));