import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Download, Filter } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const ReportsTab = () => {
  const [sessions, setSessions] = useState<any[]>([]);
  const [filteredSessions, setFilteredSessions] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [filter, setFilter] = useState<"all" | "today" | "month">("all");
  const [deviceFilter, setDeviceFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    loadDevices();
    loadSessions();
  }, [filter, deviceFilter]);

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredSessions(sessions);
    } else {
      const filtered = sessions.filter((session) =>
        session.devices?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        session.devices?.device_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        session.driver_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredSessions(filtered);
    }
  }, [searchTerm, sessions]);

  const loadDevices = async () => {
    const { data } = await supabase.from("devices").select("*");
    if (data) setDevices(data);
  };

  const loadSessions = async () => {
    let query = supabase
      .from("sessions")
      .select(`
        *,
        devices (
          device_id,
          name,
          location
        )
      `);

    const today = new Date().toISOString().split("T")[0];
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split("T")[0];

    if (filter === "today") {
      query = query.eq("date", today);
    } else if (filter === "month") {
      query = query.gte("date", monthStart);
    }

    if (deviceFilter !== "all") {
      query = query.eq("device_id", deviceFilter);
    }

    const { data } = await query;
    if (data) {
      setSessions(data);
      setFilteredSessions(data);
    }
  };

  const downloadCSV = () => {
    const headers = ["Data", "Dispositivo", "ID do Dispositivo", "Localização", "Motorista", "Horas Assistidas"];
    const csvData = filteredSessions.map((session) => [
      new Date(session.date).toLocaleDateString("pt-BR"),
      session.devices?.name || "N/A",
      session.devices?.device_id || "N/A",
      session.devices?.location || "N/A",
      session.driver_name || "Não informado",
      parseFloat(session.hours_watched || 0).toFixed(2),
    ]);

    const csvContent = [
      headers.join(","),
      ...csvData.map((row) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `relatorio-${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({ title: "Relatório baixado com sucesso!" });
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros de Relatório
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-foreground mb-2 block">Período</label>
              <Select value={filter} onValueChange={(value: any) => setFilter(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="today">Hoje</SelectItem>
                  <SelectItem value="month">Este Mês</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm text-muted-foreground mb-2 block">Dispositivo</label>
              <Select value={deviceFilter} onValueChange={setDeviceFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {devices.map((device) => (
                    <SelectItem key={device.id} value={device.id}>
                      {device.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="text-sm text-muted-foreground mb-2 block flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Buscar por nome
            </label>
            <Input
              placeholder="Buscar por nome do dispositivo, ID ou motorista..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </div>

          <Button onClick={downloadCSV} className="w-full bg-accent hover:bg-accent/90">
            <Download className="w-4 h-4 mr-2" />
            Baixar Relatório CSV
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-lg border-border bg-card">
        <CardHeader>
          <CardTitle>Resumo</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Total de Sessões</p>
              <p className="text-2xl font-bold text-foreground">{filteredSessions.length}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total de Horas</p>
              <p className="text-2xl font-bold text-primary">
                {filteredSessions
                  .reduce((acc, session) => acc + parseFloat(session.hours_watched || 0), 0)
                  .toFixed(2)}h
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {filteredSessions.map((session) => (
          <Card key={session.id} className="shadow-md border-border bg-card">
            <CardContent className="p-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Dispositivo</p>
                  <p className="font-semibold text-foreground">
                    {session.devices?.name || "Desconhecido"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Data</p>
                  <p className="font-semibold text-foreground">
                    {new Date(session.date).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Motorista</p>
                  <p className="font-semibold text-foreground">
                    {session.driver_name || "Não informado"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Horas Assistidas</p>
                  <p className="font-semibold text-primary">
                    {parseFloat(session.hours_watched || 0).toFixed(2)}h
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
