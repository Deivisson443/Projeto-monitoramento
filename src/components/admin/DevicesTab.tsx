import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Pencil, Save, Search } from "lucide-react";

export const DevicesTab = ({ isSuperAdmin }: { isSuperAdmin: boolean }) => {
  const [devices, setDevices] = useState<any[]>([]);
  const [filteredDevices, setFilteredDevices] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({ name: "", location: "", daily_hours_limit: 8, driver_name: "", device_id: "" });
  const { toast } = useToast();

  useEffect(() => {
    loadDevices();
  }, []);

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredDevices(devices);
    } else {
      const filtered = devices.filter((device) =>
        device.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        device.device_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        device.location?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredDevices(filtered);
    }
  }, [searchTerm, devices]);

  const loadDevices = async () => {
    const { data } = await supabase.from("devices").select("*");
    if (data) {
      setDevices(data);
      setFilteredDevices(data);
    }
  };

  const startEdit = (device: any) => {
    setEditingId(device.id);
    setEditData({ 
      name: device.name, 
      location: device.location || "",
      daily_hours_limit: device.daily_hours_limit || 8,
      driver_name: device.driver_name || "",
      device_id: device.device_id
    });
  };

  const saveEdit = async (id: string) => {
    // Validar device_id
    if (editData.device_id.length !== 5) {
      toast({
        title: "Erro de validação",
        description: "O ID do dispositivo deve ter exatamente 5 caracteres",
        variant: "destructive",
      });
      return;
    }

    // Validar apenas letras e números
    if (!/^[A-Z0-9]{5}$/.test(editData.device_id.toUpperCase())) {
      toast({
        title: "Erro de validação",
        description: "O ID do dispositivo deve conter apenas letras e números",
        variant: "destructive",
      });
      return;
    }

    try {
      // Atualizar o dispositivo
      const { error: deviceError } = await supabase
        .from("devices")
        .update({
          ...editData,
          device_id: editData.device_id.toUpperCase()
        })
        .eq("id", id);

      if (deviceError) {
        if (deviceError.message.includes('duplicate') || deviceError.message.includes('unique')) {
          toast({
            title: "ID duplicado",
            description: "Este ID já está em uso. Escolha outro.",
            variant: "destructive",
          });
        } else {
          throw deviceError;
        }
        return;
      }

      // Atualizar as sessões relacionadas com o nome do motorista
      if (editData.driver_name) {
        const { error: sessionsError } = await supabase
          .from("sessions")
          .update({ driver_name: editData.driver_name })
          .eq("device_id", id);

        if (sessionsError) {
          console.error("Erro ao atualizar sessões:", sessionsError);
          // Não bloquear a operação se falhar a atualização das sessões
        }
      }

      toast({ 
        title: "Dispositivo atualizado com sucesso!",
        description: "As sessões relacionadas também foram atualizadas."
      });
      setEditingId(null);
      loadDevices();
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar dispositivo",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const deleteDevice = async (id: string) => {
    const { error } = await supabase.from("devices").delete().eq("id", id);

    if (error) {
      toast({
        title: "Erro ao deletar dispositivo",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({ title: "Dispositivo deletado com sucesso!" });
      loadDevices();
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Buscar Dispositivos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Buscar por nome, ID ou localização..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {filteredDevices.map((device) => (
        <Card key={device.id} className="shadow-md border-border bg-card">
          <CardContent className="p-6">
            {editingId === device.id ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">ID do Dispositivo (5 caracteres)</label>
                  <Input
                    placeholder="EX: A1B2C"
                    value={editData.device_id}
                    onChange={(e) => setEditData({ ...editData, device_id: e.target.value.toUpperCase().slice(0, 5) })}
                    maxLength={5}
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground">
                    Apenas letras e números (5 caracteres exatos)
                  </p>
                </div>
                <Input
                  placeholder="Nome do dispositivo"
                  value={editData.name}
                  onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                />
                <Input
                  placeholder="Nome do motorista"
                  value={editData.driver_name}
                  onChange={(e) => setEditData({ ...editData, driver_name: e.target.value })}
                />
                <Input
                  placeholder="Localização"
                  value={editData.location}
                  onChange={(e) => setEditData({ ...editData, location: e.target.value })}
                />
                <div className="space-y-2">
                  <label className="text-sm font-medium">Horas de Operação por Dia</label>
                  <Input
                    type="number"
                    min="1"
                    max="24"
                    placeholder="8"
                    value={editData.daily_hours_limit}
                    onChange={(e) => setEditData({ ...editData, daily_hours_limit: parseInt(e.target.value) || 8 })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Quantas horas por dia este dispositivo deve exibir anúncios
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => saveEdit(device.id)} className="flex-1">
                    <Save className="w-4 h-4 mr-2" />
                    Salvar
                  </Button>
                  <Button variant="outline" onClick={() => setEditingId(null)}>
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h3 className="font-semibold text-foreground">{device.name}</h3>
                  {device.driver_name && (
                    <p className="text-sm text-muted-foreground">
                      Motorista: {device.driver_name}
                    </p>
                  )}
                  <p className="text-sm font-mono text-primary">ID: {device.device_id}</p>
                  <p className="text-sm text-muted-foreground">
                    Localização: {device.location || "Não definida"}
                  </p>
                  <p className="text-sm text-primary">
                    Limite diário: {device.daily_hours_limit || 8}h | Usado hoje: {(device.hours_used_today || 0).toFixed(2)}h
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => startEdit(device)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => deleteDevice(device.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
      </div>
    </div>
  );
};
