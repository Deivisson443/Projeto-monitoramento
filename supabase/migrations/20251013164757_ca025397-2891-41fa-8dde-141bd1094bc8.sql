-- Add columns to devices table for operation hours control
ALTER TABLE public.devices 
ADD COLUMN IF NOT EXISTS daily_hours_limit INTEGER DEFAULT 8,
ADD COLUMN IF NOT EXISTS last_reset_date DATE DEFAULT CURRENT_DATE,
ADD COLUMN IF NOT EXISTS hours_used_today NUMERIC DEFAULT 0;

-- Create function to reset daily hours
CREATE OR REPLACE FUNCTION reset_device_hours()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE public.devices
  SET hours_used_today = 0,
      last_reset_date = CURRENT_DATE
  WHERE last_reset_date < CURRENT_DATE;
END;
$$;