-- Passo 1: Adiciona o role super_admin ao enum existente
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'super_admin';