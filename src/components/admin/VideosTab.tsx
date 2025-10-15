import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Plus, Upload, X, Power, PowerOff } from "lucide-react";
import { z } from "zod";

// Validation schemas
const videoUrlSchema = z.string()
  .url({ message: "URL inválida" })
  .refine((url) => {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  }, { message: "URL deve começar com http:// ou https://" });

const videoTextSchema = z.object({
  title: z.string()
    .trim()
    .min(1, { message: "Título é obrigatório" })
    .max(200, { message: "Título deve ter no máximo 200 caracteres" }),
  advertiser_name: z.string()
    .trim()
    .min(1, { message: "Nome do anunciante é obrigatório" })
    .max(100, { message: "Nome do anunciante deve ter no máximo 100 caracteres" }),
  display_order: z.number().int().min(0, { message: "Ordem deve ser um número positivo" })
});

export const VideosTab = ({ isSuperAdmin }: { isSuperAdmin: boolean }) => {
  const [videos, setVideos] = useState<any[]>([]);
  const [newVideo, setNewVideo] = useState({ 
    url: "", 
    title: "", 
    advertiser_name: "",
    display_order: 0,
    is_priority: false,
    priority_minutes: 0
  });
  const [priorityTimeInput, setPriorityTimeInput] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<any>(null);
  const [editTimeInput, setEditTimeInput] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    loadVideos();
  }, []);

  const loadVideos = async () => {
    const { data } = await supabase
      .from("videos")
      .select("*")
      .order('display_order', { ascending: true });
    if (data) setVideos(data);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('video/')) {
        toast({
          title: "Arquivo inválido",
          description: "Por favor, selecione um arquivo de vídeo",
          variant: "destructive",
        });
        return;
      }

      const maxSize = 100 * 1024 * 1024; // 100MB
      if (file.size > maxSize) {
        toast({
          title: "Arquivo muito grande",
          description: "O arquivo deve ter no máximo 100MB",
          variant: "destructive",
        });
        return;
      }

      setUploadFile(file);
      setNewVideo({ ...newVideo, url: "" });
    }
  };

  const parseTimeInput = (input: string): number => {
    if (!input) return 0;
    
    const trimmed = input.trim().toLowerCase();
    
    // Se terminar com 'h', converter horas para minutos
    if (trimmed.endsWith('h')) {
      const hours = parseFloat(trimmed.slice(0, -1));
      return isNaN(hours) ? 0 : Math.round(hours * 60);
    }
    
    // Caso contrário, assumir que são minutos
    const minutes = parseFloat(trimmed);
    return isNaN(minutes) ? 0 : Math.round(minutes);
  };

  const formatTimeDisplay = (minutes: number): string => {
    if (minutes === 0) return "";
    if (minutes >= 60 && minutes % 60 === 0) {
      return `${minutes / 60}h`;
    }
    return `${minutes}`;
  };

  const handlePriorityTimeChange = (value: string) => {
    setPriorityTimeInput(value);
    const minutes = parseTimeInput(value);
    setNewVideo({ ...newVideo, priority_minutes: minutes });
  };

  const handleEditTimeChange = (value: string) => {
    setEditTimeInput(value);
    const minutes = parseTimeInput(value);
    setEditData({ ...editData, priority_minutes: minutes });
  };

  const addVideo = async () => {
    // Validate text fields
    try {
      videoTextSchema.parse({
        title: newVideo.title,
        advertiser_name: newVideo.advertiser_name,
        display_order: newVideo.display_order
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Erro de validação",
          description: error.errors[0].message,
          variant: "destructive",
        });
      }
      return;
    }

    // Validate URL if provided (not file upload)
    if (newVideo.url && !uploadFile) {
      try {
        videoUrlSchema.parse(newVideo.url);
      } catch (error) {
        if (error instanceof z.ZodError) {
          toast({
            title: "URL inválida",
            description: error.errors[0].message,
            variant: "destructive",
          });
        }
        return;
      }
    }

    if (!newVideo.url && !uploadFile) {
      toast({
        title: "Erro",
        description: "Forneça uma URL ou selecione um arquivo",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    try {
      let videoData: any = {
        title: newVideo.title.trim(),
        advertiser_name: newVideo.advertiser_name.trim(),
        display_order: newVideo.display_order,
        is_priority: newVideo.is_priority,
        priority_minutes: newVideo.is_priority ? newVideo.priority_minutes : 0,
      };

      if (uploadFile) {
        const fileExt = uploadFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('videos')
          .upload(filePath, uploadFile, {
            cacheControl: '3600',
            upsert: false
          });

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('videos')
          .getPublicUrl(filePath);

        videoData.url = publicUrl;
        videoData.storage_path = filePath;
        videoData.file_size = uploadFile.size;
      } else {
        videoData.url = newVideo.url;
      }

      const { error } = await supabase.from("videos").insert([videoData]);

      if (error) throw error;

      toast({ title: "Vídeo adicionado com sucesso!" });
      
      setNewVideo({ 
        url: "", 
        title: "", 
        advertiser_name: "",
        display_order: 0,
        is_priority: false,
        priority_minutes: 0
      });
      setPriorityTimeInput("");
      setUploadFile(null);
      loadVideos();
    } catch (error: any) {
      toast({
        title: "Erro ao adicionar vídeo",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from("videos")
        .update({ is_active: !currentStatus })
        .eq("id", id);

      if (error) throw error;

      toast({ 
        title: !currentStatus ? "Vídeo ativado!" : "Vídeo desativado!",
        description: !currentStatus ? "O vídeo será exibido" : "O vídeo não será exibido"
      });
      loadVideos();
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar status",
        description: error.message,
        variant: "destructive",
      });
    }
  };


  const deleteVideo = async (id: string, storagePath?: string) => {
    try {
      if (storagePath) {
        await supabase.storage.from('videos').remove([storagePath]);
      }

      const { error } = await supabase.from("videos").delete().eq("id", id);

      if (error) throw error;

      toast({ title: "Vídeo deletado com sucesso!" });
      loadVideos();
    } catch (error: any) {
      toast({
        title: "Erro ao deletar vídeo",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const startEdit = (video: any) => {
    setEditingId(video.id);
    setEditData({
      display_order: video.display_order || 0,
      is_priority: video.is_priority || false,
      priority_minutes: video.priority_minutes || 0,
    });
    setEditTimeInput(formatTimeDisplay(video.priority_minutes || 0));
  };

  const saveEdit = async (id: string) => {
    try {
      const { error } = await supabase
        .from("videos")
        .update({
          display_order: editData.display_order,
          is_priority: editData.is_priority,
          priority_minutes: editData.is_priority ? editData.priority_minutes : 0,
        })
        .eq("id", id);

      if (error) throw error;

      toast({ title: "Configurações atualizadas!" });
      setEditingId(null);
      setEditData(null);
      setEditTimeInput("");
      loadVideos();
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      {isSuperAdmin && (
        <Card className="shadow-lg border-border bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Adicionar Novo Vídeo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="video-title">Título do Vídeo</Label>
              <Input
                id="video-title"
                placeholder="Nome do vídeo"
                value={newVideo.title}
                onChange={(e) => setNewVideo({ ...newVideo, title: e.target.value })}
                maxLength={200}
              />
              <p className="text-xs text-muted-foreground">
                {newVideo.title.length}/200 caracteres
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="advertiser-name">Nome do Anunciante</Label>
              <Input
                id="advertiser-name"
                placeholder="Nome da empresa"
                value={newVideo.advertiser_name}
                onChange={(e) => setNewVideo({ ...newVideo, advertiser_name: e.target.value })}
                maxLength={100}
              />
              <p className="text-xs text-muted-foreground">
                {newVideo.advertiser_name.length}/100 caracteres
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="video-url">URL do Vídeo</Label>
              <Input
                id="video-url"
                placeholder="https://exemplo.com/video.mp4"
                value={newVideo.url}
                onChange={(e) => setNewVideo({ ...newVideo, url: e.target.value })}
                disabled={!!uploadFile}
              />
              <p className="text-xs text-muted-foreground">
                Deve começar com http:// ou https://
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-full h-px bg-border" />
              <span className="text-sm text-muted-foreground whitespace-nowrap">OU</span>
              <div className="w-full h-px bg-border" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="video-file">Upload de Arquivo</Label>
              <div className="flex gap-2">
                <Input
                  id="video-file"
                  type="file"
                  accept="video/*"
                  onChange={handleFileChange}
                  disabled={!!newVideo.url}
                />
                {uploadFile && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setUploadFile(null)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
              {uploadFile && (
                <p className="text-xs text-muted-foreground">
                  Arquivo: {uploadFile.name} ({(uploadFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="display-order">Ordem de Exibição</Label>
              <Input
                id="display-order"
                type="number"
                min="0"
                placeholder="0"
                value={newVideo.display_order}
                onChange={(e) => setNewVideo({ ...newVideo, display_order: parseInt(e.target.value) || 0 })}
              />
            </div>

            <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="is-priority"
                  checked={newVideo.is_priority}
                  onChange={(e) => setNewVideo({ ...newVideo, is_priority: e.target.checked })}
                  className="w-4 h-4"
                />
                <Label htmlFor="is-priority" className="cursor-pointer">Vídeo Prioritário</Label>
              </div>

              {newVideo.is_priority && (
                <div className="space-y-2">
                  <Label htmlFor="priority-time">Tempo de Exibição</Label>
                  <Input
                    id="priority-time"
                    type="text"
                    placeholder="8h ou 480"
                    value={priorityTimeInput}
                    onChange={(e) => handlePriorityTimeChange(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Digite "8h" para 8 horas ou "480" para 480 minutos
                  </p>
                </div>
              )}
            </div>

            <Button 
              onClick={addVideo} 
              disabled={uploading}
              className="w-full"
            >
              {uploading ? (
                <>
                  <Upload className="w-4 h-4 mr-2 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar Vídeo
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {!isSuperAdmin && (
        <Card className="shadow-lg border-border bg-card">
          <CardHeader>
            <CardTitle className="text-muted-foreground">⚠️ Modo Visualização</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Você tem permissão apenas para visualizar os vídeos. Entre em contato com um Super Admin para adicionar, editar ou remover conteúdo.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {videos.map((video) => (
          <Card key={video.id} className="shadow-md border-border bg-card">
            <CardContent className="p-6">
              {editingId === video.id ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Ordem de Exibição</Label>
                    <Input
                      type="number"
                      min="0"
                      value={editData.display_order}
                      onChange={(e) => setEditData({ ...editData, display_order: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="space-y-3 p-4 border rounded-lg">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={editData.is_priority}
                        onChange={(e) => setEditData({ ...editData, is_priority: e.target.checked })}
                        className="w-4 h-4"
                      />
                      <Label className="cursor-pointer">Vídeo Prioritário</Label>
                    </div>

                    {editData.is_priority && (
                      <div className="space-y-2">
                        <Label>Tempo de Exibição</Label>
                        <Input
                          type="text"
                          placeholder="8h ou 480"
                          value={editTimeInput}
                          onChange={(e) => handleEditTimeChange(e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground">
                          Digite "8h" para 8 horas ou "480" para 480 minutos
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={() => saveEdit(video.id)} className="flex-1">
                      Salvar
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setEditingId(null);
                        setEditData(null);
                      }}
                      className="flex-1"
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-foreground">{video.title}</h3>
                        {video.is_priority && (
                          <span className="px-2 py-1 text-xs bg-primary/10 text-primary rounded-full">
                            Prioritário: {video.priority_minutes >= 60 
                              ? `${(video.priority_minutes / 60).toFixed(1)}h` 
                              : `${video.priority_minutes} min`}
                          </span>
                        )}
                        <span className="px-2 py-1 text-xs bg-secondary text-secondary-foreground rounded-full">
                          Ordem: {video.display_order}
                        </span>
                        {!video.is_active && (
                          <span className="px-2 py-1 text-xs bg-destructive/10 text-destructive rounded-full">
                            Desativado
                          </span>
                        )}
                        {video.is_active && (
                          <span className="px-2 py-1 text-xs bg-green-500/10 text-green-600 rounded-full">
                            Ativo
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">Anunciante: {video.advertiser_name}</p>
                      <p className="text-xs text-muted-foreground truncate max-w-md">
                        {video.storage_path ? `📁 Arquivo: ${video.storage_path}` : `🔗 URL: ${video.url}`}
                      </p>
                      {video.file_size && (
                        <p className="text-xs text-muted-foreground">
                          Tamanho: {(video.file_size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant={video.is_active ? "outline" : "default"}
                        size="sm"
                        onClick={() => toggleActive(video.id, video.is_active)}
                        className={video.is_active ? "" : "bg-green-600 hover:bg-green-700"}
                      >
                        {video.is_active ? (
                          <>
                            <PowerOff className="w-4 h-4 mr-1" />
                            Desativar
                          </>
                        ) : (
                          <>
                            <Power className="w-4 h-4 mr-1" />
                            Ativar
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startEdit(video)}
                      >
                        Configurar
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteVideo(video.id, video.storage_path)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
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
