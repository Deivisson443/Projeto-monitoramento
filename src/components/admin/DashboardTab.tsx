import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Monitor, Clock, Calendar } from "lucide-react";

export const DashboardTab = () => {
  const [topDevices, setTopDevices] = useState<any[]>([]);
  const [newDevices, setNewDevices] = useState<any[]>([]);
  const [totalHours, setTotalHours] = useState(0);
  const [totalDevices, setTotalDevices] = useState(0);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    // Obter primeiro e último dia do mês atual
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

    // Buscar sessões do mês com informações do dispositivo
    const { data: sessions } = await supabase
      .from("sessions")
      .select(`
        *,
        devices!inner (
          id,
          name,
          device_id,
          driver_name,
          location
        )
      `)
      .gte("date", firstDay)
      .lte("date", lastDay);

    if (sessions) {
      // Calcular total de horas
      const total = sessions.reduce((sum, session) => sum + (session.hours_watched || 0), 0);
      setTotalHours(total);

      // Agrupar por dispositivo e somar horas
      const deviceHours = sessions.reduce((acc: any, session: any) => {
        const deviceId = session.device_id;
        if (!acc[deviceId]) {
          acc[deviceId] = {
            device: session.devices,
            totalHours: 0
          };
        }
        acc[deviceId].totalHours += session.hours_watched || 0;
        return acc;
      }, {});

      // Converter para array e ordenar
      const sortedDevices = Object.values(deviceHours)
        .sort((a: any, b: any) => b.totalHours - a.totalHours)
        .slice(0, 5);

      setTopDevices(sortedDevices);
    }

    // Buscar novos dispositivos do mês
    const { data: devices } = await supabase
      .from("devices")
      .select("*")
      .gte("created_at", firstDay)
      .order("created_at", { ascending: false });

    if (devices) {
      setNewDevices(devices);
    }

    // Buscar total de dispositivos
    const { count } = await supabase
      .from("devices")
      .select("*", { count: "exact", head: true });

    setTotalDevices(count || 0);
  };

  const formatHours = (hours: number) => {
    return hours.toFixed(2);
  };

  const getMonthName = () => {
    const months = [
      "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
      "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ];
    return months[new Date().getMonth()];
  };

  return (
    <div className="space-y-6">
      {/* Cards de Métricas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Horas - {getMonthName()}</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatHours(totalHours)}h</div>
            <p className="text-xs text-muted-foreground">
              Horas assistidas neste mês
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Dispositivos</CardTitle>
            <Monitor className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDevices}</div>
            <p className="text-xs text-muted-foreground">
              Dispositivos cadastrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Novos Este Mês</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{newDevices.length}</div>
            <p className="text-xs text-muted-foreground">
              Dispositivos adicionados
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Top 5 Dispositivos */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Top 5 Dispositivos - {getMonthName()}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {topDevices.length > 0 ? (
            <div className="space-y-4">
              {topDevices.map((item: any, index: number) => (
                <div
                  key={item.device.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary font-bold">
                      #{index + 1}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {item.device.name}
                      </h3>
                      <div className="flex gap-4 text-sm text-muted-foreground">
                        <span>ID: {item.device.device_id}</span>
                        {item.device.driver_name && (
                          <span>Motorista: {item.device.driver_name}</span>
                        )}
                        {item.device.location && (
                          <span>Local: {item.device.location}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary">
                      {formatHours(item.totalHours)}h
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {((item.totalHours / totalHours) * 100).toFixed(1)}% do total
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              Nenhum dado disponível para este mês
            </p>
          )}
        </CardContent>
      </Card>

      {/* Novos Dispositivos */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Monitor className="w-5 h-5" />
            Novos Dispositivos - {getMonthName()}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {newDevices.length > 0 ? (
            <div className="space-y-3">
              {newDevices.map((device) => (
                <div
                  key={device.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent/50 transition-colors"
                >
                  <div>
                    <h3 className="font-semibold text-foreground">{device.name}</h3>
                    <div className="flex gap-3 text-sm text-muted-foreground">
                      <span className="font-mono">ID: {device.device_id}</span>
                      {device.driver_name && <span>Motorista: {device.driver_name}</span>}
                      {device.location && <span>Local: {device.location}</span>}
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(device.created_at).toLocaleDateString('pt-BR')}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              Nenhum dispositivo novo este mês
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
