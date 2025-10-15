-- Passo 2: Atualiza as políticas de RLS para permitir apenas super_admins gerenciar roles
DROP POLICY IF EXISTS "Only admins can manage roles" ON public.user_roles;

CREATE POLICY "Super admins can insert roles" 
ON public.user_roles
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Super admins can delete roles" 
ON public.user_roles
FOR DELETE
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Super admins can update roles" 
ON public.user_roles
FOR UPDATE
USING (has_role(auth.uid(), 'super_admin'::app_role));