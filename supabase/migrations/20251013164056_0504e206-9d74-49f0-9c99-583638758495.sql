-- Create storage bucket for videos
INSERT INTO storage.buckets (id, name, public)
VALUES ('videos', 'videos', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public to view videos
CREATE POLICY "Anyone can view videos"
ON storage.objects
FOR SELECT
USING (bucket_id = 'videos');

-- Only admins can upload videos
CREATE POLICY "Only admins can upload videos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'videos' 
  AND public.has_role(auth.uid(), 'admin')
);

-- Only admins can update videos
CREATE POLICY "Only admins can update videos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'videos'
  AND public.has_role(auth.uid(), 'admin')
);

-- Only admins can delete videos
CREATE POLICY "Only admins can delete videos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'videos'
  AND public.has_role(auth.uid(), 'admin')
);

-- Add storage_path column to videos table
ALTER TABLE public.videos 
ADD COLUMN IF NOT EXISTS storage_path TEXT,
ADD COLUMN IF NOT EXISTS file_size BIGINT;

-- Make url nullable since we might have storage_path instead
ALTER TABLE public.videos 
ALTER COLUMN url DROP NOT NULL;