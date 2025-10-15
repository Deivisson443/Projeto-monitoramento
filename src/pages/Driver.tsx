import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { BarChart3, LogOut } from "lucide-react";

const Driver = () => {
  const [videos, setVideos] = useState<any[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [showStatsDialog, setShowStatsDialog] = useState(false);
  const [deviceId, setDeviceId] = useState("");
  const [deviceDbId, setDeviceDbId] = useState<string | null>(null);
  const [deviceName, setDeviceName] = useState("");
  const [driverName, setDriverName] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [startTime, setStartTime] = useState(Date.now());
  const [pausedTime, setPausedTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [dailyHoursLimit, setDailyHoursLimit] = useState(8);
  const [hoursUsedToday, setHoursUsedToday] = useState(0);
  const [todayHours, setTodayHours] = useState(0);
  const [monthHours, setMonthHours] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const checkIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    initializeDevice();

    const preventInteraction = (e: Event) => e.preventDefault();
    document.addEventListener("contextmenu", preventInteraction);
    document.addEventListener("selectstart", preventInteraction);

    return () => {
      document.removeEventListener("contextmenu", preventInteraction);
      document.removeEventListener("selectstart", preventInteraction);
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
      }
      if (isPlaying) {
        updateDeviceHours();
      }
    };
  }, []);

  useEffect(() => {
    if (isPlaying && deviceDbId) {
      // Verificar limite a cada minuto
      checkIntervalRef.current = setInterval(() => {
        checkHoursLimit();
      }, 60000); // 1 minuto

      return () => {
        if (checkIntervalRef.current) {
          clearInterval(checkIntervalRef.current);
        }
      };
    }
  }, [isPlaying, deviceDbId, hoursUsedToday, dailyHoursLimit]);

  // Renovar URLs assinadas a cada 1 hora
  useEffect(() => {
    if (videos.length === 0 || !deviceDbId) return;
    
    const urlRenewalInterval = setInterval(() => {
      loadVideos(); // Recarrega os vídeos com novas URLs assinadas
    }, 3600000); // 1 hora em milissegundos
    
    return () => clearInterval(urlRenewalInterval);
  }, [videos.length, deviceDbId]);

  const initializeDevice = async () => {
    let storedDeviceId = localStorage.getItem("deviceId");
    if (!storedDeviceId) {
      // Gerar ID de 5 caracteres (letras e números)
      storedDeviceId = Array.from({ length: 5 }, () => 
        '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 36)]
      ).join('');
      localStorage.setItem("deviceId", storedDeviceId);
    }
    setDeviceId(storedDeviceId);

    // Buscar ou criar dispositivo
    let { data: device } = await supabase
      .from("devices")
      .select("*")
      .eq("device_id", storedDeviceId)
      .maybeSingle();

    if (!device) {
      const { data: newDevice } = await supabase
        .from("devices")
        .insert({ 
          device_id: storedDeviceId, 
          name: "Novo Dispositivo", 
          location: "",
          daily_hours_limit: 8,
          hours_used_today: 0,
          last_reset_date: new Date().toISOString().split('T')[0]
        })
        .select()
        .single();
      device = newDevice;
    }

    if (device) {
      setDeviceDbId(device.id);
      setDeviceName(device.name || "Dispositivo");
      setDriverName(device.driver_name || "Motorista");
      setDailyHoursLimit(device.daily_hours_limit || 8);
      
      // Resetar horas se for um novo dia
      const today = new Date().toISOString().split('T')[0];
      if (device.last_reset_date !== today) {
        await supabase
          .from("devices")
          .update({ 
            hours_used_today: 0, 
            last_reset_date: today 
          })
          .eq("id", device.id);
        setHoursUsedToday(0);
      } else {
        setHoursUsedToday(device.hours_used_today || 0);
      }

      // Verificar se já atingiu o limite
      if ((device.hours_used_today || 0) >= (device.daily_hours_limit || 8)) {
        setIsPlaying(false);
        toast({
          title: "Limite diário atingido",
          description: `Este dispositivo já exibiu ${device.daily_hours_limit}h de anúncios hoje.`,
        });
        setTimeout(() => navigate("/"), 2000);
        return;
      }

      createSession(device.id);
      loadVideos();
      loadDriverStats(device.id);
    }
  };

  const checkHoursLimit = async () => {
    const currentHours = (Date.now() - startTime) / (1000 * 60 * 60);
    const totalHours = hoursUsedToday + currentHours;

    if (totalHours >= dailyHoursLimit) {
      await updateDeviceHours();
      setIsPlaying(false);
      
      toast({
        title: "Limite diário atingido",
        description: `Este dispositivo completou ${dailyHoursLimit}h de exibição hoje.`,
      });
      
      setTimeout(() => navigate("/"), 2000);
    }
  };

  const updateDeviceHours = async () => {
    if (!deviceDbId) return;
    
    const currentSessionHours = (Date.now() - startTime) / (1000 * 60 * 60);
    const totalHours = hoursUsedToday + currentSessionHours;
    
    await supabase
      .from("devices")
      .update({ hours_used_today: totalHours })
      .eq("id", deviceDbId);

    if (sessionId) {
      await supabase
        .from("sessions")
        .update({ hours_watched: currentSessionHours })
        .eq("id", sessionId);
    }
  };

  const createSession = async (devId: string) => {
    const today = new Date().toISOString().split("T")[0];
    const { data: existingSession } = await supabase
      .from("sessions")
      .select("id")
      .eq("device_id", devId)
      .eq("date", today)
      .maybeSingle();

    if (existingSession) {
      setSessionId(existingSession.id);
    } else {
      const { data: newSession } = await supabase
        .from("sessions")
        .insert({ device_id: devId, driver_name: "Motorista", date: today })
        .select()
        .single();
      
      if (newSession) setSessionId(newSession.id);
    }
  };

  const loadDriverStats = async (deviceId: string) => {
    const today = new Date().toISOString().split('T')[0];
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString().split('T')[0];
    
    // Horas de hoje
    const { data: todaySessions } = await supabase
      .from("sessions")
      .select("hours_watched")
      .eq("device_id", deviceId)
      .eq("date", today);

    if (todaySessions) {
      const total = todaySessions.reduce((sum, s) => sum + (s.hours_watched || 0), 0);
      setTodayHours(total);
    }

    // Horas do mês
    const { data: monthSessions } = await supabase
      .from("sessions")
      .select("hours_watched")
      .eq("device_id", deviceId)
      .gte("date", firstDayOfMonth);

    if (monthSessions) {
      const total = monthSessions.reduce((sum, s) => sum + (s.hours_watched || 0), 0);
      setMonthHours(total);
    }
  };

  const handleOpenStats = () => {
    if (deviceDbId) {
      loadDriverStats(deviceDbId);
    }
    // Pausar o vídeo e salvar o tempo pausado
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setPausedTime(Date.now());
    setShowStatsDialog(true);
  };

  const handleCloseStats = () => {
    // Retomar o vídeo e ajustar o startTime
    if (videoRef.current) {
      videoRef.current.play().catch(err => console.error("Erro ao retomar vídeo:", err));
    }
    if (pausedTime > 0) {
      const pauseDuration = Date.now() - pausedTime;
      setStartTime(prev => prev + pauseDuration);
      setPausedTime(0);
    }
    setShowStatsDialog(false);
  };

  const loadVideos = async () => {
    const { data } = await supabase
      .from("videos")
      .select("*")
      .eq('is_active', true)
      .order('display_order', { ascending: true });
    
    if (data && data.length > 0) {
      // Gerar URLs assinadas para vídeos uploadados
      const videosWithUrls = await Promise.all(
        data.map(async (video) => {
          // Se tem storage_path, é vídeo uploadado - precisa URL assinada
          if (video.storage_path) {
            const { data: signedData } = await supabase.storage
              .from('videos')
              .createSignedUrl(video.storage_path, 7200); // 2 horas de validade
            
            return { ...video, url: signedData?.signedUrl || video.url };
          }
          // Se tem URL externa, usa diretamente
          return video;
        })
      );
      setVideos(videosWithUrls);
    }
  };

  const handleVideoEnd = () => {
    // Se houver apenas 1 vídeo, o atributo loop cuida do replay
    if (videos.length > 1) {
      const nextIndex = (currentVideoIndex + 1) % videos.length;
      setCurrentVideoIndex(nextIndex);
      
      // Força o vídeo a tocar imediatamente
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.play().catch(err => console.error("Erro ao tocar vídeo:", err));
        }
      }, 100);
    }
  };

  const handleBackClick = async () => {
    // Check if user is authenticated with admin/super_admin role
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id);
      
      if (roles?.some(r => r.role === 'admin' || r.role === 'super_admin')) {
        await updateDeviceHours();
        navigate("/");
        return;
      }
    }
    
    // If not authenticated or not an admin, redirect to login
    toast({
      title: "Autenticação necessária",
      description: "Faça login como administrador para continuar.",
    });
    await updateDeviceHours();
    navigate("/admin-login");
  };

  if (!isPlaying) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center text-foreground">
          <h2 className="text-2xl font-bold mb-4">Limite diário atingido</h2>
          <p className="text-muted-foreground mb-4">
            Este dispositivo já exibiu {dailyHoursLimit}h de anúncios hoje.
          </p>
          <Button onClick={() => navigate("/")}>
            Voltar ao Menu
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-background flex items-center justify-center">
      {videos.length > 0 ? (
        <video
          ref={videoRef}
          src={videos[currentVideoIndex]?.url}
          className="w-full h-screen object-cover"
          autoPlay
          loop={videos.length === 1}
          muted
          playsInline
          onEnded={handleVideoEnd}
          onError={(e) => {
            console.error("Erro ao carregar vídeo:", e);
            handleVideoEnd();
          }}
        />
      ) : (
        <div className="text-center text-foreground">
          <h2 className="text-2xl font-bold mb-4">Nenhum vídeo disponível</h2>
          <p className="text-muted-foreground">Solicite ao administrador que adicione vídeos.</p>
        </div>
      )}

      <div className="absolute top-4 right-4 bg-black/50 text-white px-4 py-2 rounded-lg">
        <p className="text-sm">
          Usado hoje: {(hoursUsedToday + ((Date.now() - startTime) / (1000 * 60 * 60))).toFixed(2)}h / {dailyHoursLimit}h
        </p>
      </div>

      <div className="absolute top-4 left-4">
        <Button
          onClick={handleOpenStats}
          className="bg-primary/80 hover:bg-primary gap-2"
          size="sm"
        >
          <BarChart3 className="w-4 h-4" />
          Minhas Horas
        </Button>
      </div>

      <Button
        onClick={handleBackClick}
        variant="ghost"
        size="icon"
        className="absolute bottom-8 left-1/2 -translate-x-1/2 opacity-50 hover:opacity-100"
      >
        <LogOut className="w-5 h-5" />
      </Button>

      <Dialog open={showStatsDialog} onOpenChange={(open) => !open && handleCloseStats()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Estatísticas de Horas</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Motorista</p>
              <p className="text-2xl font-bold text-foreground">{driverName}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Dispositivo</p>
              <p className="text-lg font-semibold text-foreground">{deviceName}</p>
              <p className="text-sm font-mono text-muted-foreground">ID: {deviceId}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-primary/10 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Hoje</p>
                <p className="text-3xl font-bold text-primary">{todayHours.toFixed(2)}h</p>
              </div>
              <div className="p-4 bg-accent/10 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Este Mês</p>
                <p className="text-3xl font-bold text-accent-foreground">{monthHours.toFixed(2)}h</p>
              </div>
            </div>
            <div className="pt-2">
              <Button onClick={handleCloseStats} className="w-full">
                Fechar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Driver;
