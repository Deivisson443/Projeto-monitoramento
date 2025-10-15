-- Criar tabela de vídeos
CREATE TABLE public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  advertiser_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Criar tabela de dispositivos
CREATE TABLE public.devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  location TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Criar tabela de sessões
CREATE TABLE public.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id UUID REFERENCES public.devices(id) ON DELETE CASCADE,
  driver_name TEXT,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  hours_watched DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Criar tabela de configurações (para senha do admin)
CREATE TABLE public.settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Inserir senha padrão do admin (senha: admin123)
INSERT INTO public.settings (key, value) VALUES ('admin_password', 'admin123');

-- Habilitar RLS
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- Políticas RLS - permitir acesso público para leitura e escrita (app público)
CREATE POLICY "Allow public read on videos" ON public.videos FOR SELECT USING (true);
CREATE POLICY "Allow public insert on videos" ON public.videos FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on videos" ON public.videos FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on videos" ON public.videos FOR DELETE USING (true);

CREATE POLICY "Allow public read on devices" ON public.devices FOR SELECT USING (true);
CREATE POLICY "Allow public insert on devices" ON public.devices FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on devices" ON public.devices FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on devices" ON public.devices FOR DELETE USING (true);

CREATE POLICY "Allow public read on sessions" ON public.sessions FOR SELECT USING (true);
CREATE POLICY "Allow public insert on sessions" ON public.sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on sessions" ON public.sessions FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on sessions" ON public.sessions FOR DELETE USING (true);

CREATE POLICY "Allow public read on settings" ON public.settings FOR SELECT USING (true);
CREATE POLICY "Allow public update on settings" ON public.settings FOR UPDATE USING (true);

-- Índices para melhor performance
CREATE INDEX idx_sessions_device_date ON public.sessions(device_id, date);
CREATE INDEX idx_sessions_date ON public.sessions(date);
CREATE INDEX idx_devices_device_id ON public.devices(device_id);