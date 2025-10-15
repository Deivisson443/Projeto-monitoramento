-- Add columns to videos table for display control
ALTER TABLE public.videos 
ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS priority_minutes INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_priority BOOLEAN DEFAULT false;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_videos_display_order ON public.videos(display_order);
CREATE INDEX IF NOT EXISTS idx_videos_priority ON public.videos(is_priority, priority_minutes);