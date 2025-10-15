-- Remove a constraint de tamanho do device_id que está causando problemas
ALTER TABLE public.devices DROP CONSTRAINT IF EXISTS device_id_length_check;

-- Adiciona uma constraint mais flexível que aceita device_id com 5 caracteres ou mais
ALTER TABLE public.devices ADD CONSTRAINT device_id_length_check 
CHECK (char_length(device_id) >= 5 AND char_length(device_id) <= 10);