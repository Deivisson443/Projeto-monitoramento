import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Calendar, Search } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const SessionsTab = ({ isSuperAdmin }: { isSuperAdmin: boolean }) => {
  const [sessions, setSessions] = useState<any[]>([]);
  const [filteredSessions, setFilteredSessions] = useState<any[]>([]);
  const [filter, setFilter] = useState<"today" | "month">("today");
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    loadSessions();
  }, [filter]);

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

  const loadSessions = async () => {
    let query = supabase
      .from("sessions")
      .select(`
        *,
        devices (
          device_id,
          name
        )
      `);

    const today = new Date().toISOString().split("T")[0];
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split("T")[0];

    if (filter === "today") {
      query = query.eq("date", today);
    } else {
      query = query.gte("date", monthStart);
    }

    const { data } = await query;
    if (data) {
      setSessions(data);
      setFilteredSessions(data);
    }
  };

  const deleteSession = async (id: string) => {
    const { error } = await supabase.from("sessions").delete().eq("id", id);

    if (error) {
      toast({
        title: "Erro ao deletar sessão",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({ title: "Sessão deletada com sucesso!" });
      loadSessions();
    }
  };

  const getTotalHours = () => {
    return filteredSessions.reduce((acc, session) => acc + parseFloat(session.hours_watched || 0), 0).toFixed(2);
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Filtrar Sessões
            </span>
            <Select value={filter} onValueChange={(value: any) => setFilter(value)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Hoje</SelectItem>
                <SelectItem value="month">Este Mês</SelectItem>
              </SelectContent>
            </Select>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm text-muted-foreground mb-2 block flex items-center gap-2">
              <Search className="w-4 h-4" />
              Buscar por dispositivo ou motorista
            </label>
            <Input
              placeholder="Buscar por nome do dispositivo, ID ou motorista..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </div>
          <div className="pt-2 border-t border-border">
            <p className="text-2xl font-bold text-primary">
              Total: {getTotalHours()} horas
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {filteredSessions.length} sessão(ões) encontrada(s)
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {filteredSessions.map((session) => (
          <Card key={session.id} className="shadow-md border-border bg-card">
            <CardContent className="flex items-center justify-between p-6">
              <div className="space-y-1">
                <h3 className="font-semibold text-foreground">
                  {session.devices?.name || "Dispositivo desconhecido"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  ID: {session.devices?.device_id || "N/A"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Motorista: {session.driver_name || "Não informado"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Data: {new Date(session.date).toLocaleDateString("pt-BR")}
                </p>
                <p className="text-sm font-medium text-primary">
                  Horas assistidas: {parseFloat(session.hours_watched || 0).toFixed(2)}h
                </p>
              </div>
              <Button
                variant="destructive"
                size="icon"
                onClick={() => deleteSession(session.id)}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
