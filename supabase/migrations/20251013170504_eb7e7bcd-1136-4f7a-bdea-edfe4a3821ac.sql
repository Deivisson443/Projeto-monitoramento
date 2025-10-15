-- Create function to generate random 5-character ID
CREATE OR REPLACE FUNCTION generate_device_id()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_id TEXT;
  id_exists BOOLEAN;
BEGIN
  LOOP
    -- Generate random 5-character alphanumeric ID (uppercase)
    new_id := UPPER(substring(md5(random()::text || clock_timestamp()::text) from 1 for 5));
    
    -- Check if ID already exists
    SELECT EXISTS(SELECT 1 FROM devices WHERE device_id = new_id) INTO id_exists;
    
    -- Exit loop if ID is unique
    EXIT WHEN NOT id_exists;
  END LOOP;
  
  RETURN new_id;
END;
$$;

-- Update existing devices to have 5-character IDs
DO $$
DECLARE
  device_record RECORD;
  new_id TEXT;
BEGIN
  FOR device_record IN SELECT id FROM devices WHERE char_length(device_id) != 5
  LOOP
    new_id := generate_device_id();
    UPDATE devices SET device_id = new_id WHERE id = device_record.id;
  END LOOP;
END $$;

-- Now add the constraint
ALTER TABLE public.devices 
ADD CONSTRAINT device_id_length_check 
CHECK (char_length(device_id) = 5);