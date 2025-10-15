-- Add is_active column to videos table
ALTER TABLE public.videos 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_videos_is_active ON public.videos(is_active);