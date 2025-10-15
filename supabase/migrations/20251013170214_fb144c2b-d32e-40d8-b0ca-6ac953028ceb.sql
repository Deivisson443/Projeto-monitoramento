-- Add driver_name column to devices table
ALTER TABLE public.devices 
ADD COLUMN IF NOT EXISTS driver_name TEXT;