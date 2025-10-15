-- Corrigir exposição pública de dados nas tabelas devices e sessions
-- Manter INSERT público (necessário para Driver page) mas restringir SELECT para admins

-- DEVICES TABLE
-- Remover política de leitura pública
DROP POLICY IF EXISTS "Allow public read on devices" ON public.devices;

-- Criar política para admins lerem todos os devices
CREATE POLICY "Admins can read all devices" ON public.devices
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'super_admin'::app_role)
);

-- SESSIONS TABLE
-- Remover política de leitura pública
DROP POLICY IF EXISTS "Allow public read on sessions" ON public.sessions;

-- Criar política para admins lerem todas as sessions
CREATE POLICY "Admins can read all sessions" ON public.sessions
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'super_admin'::app_role)
);