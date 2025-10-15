import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DashboardTab } from "@/components/admin/DashboardTab";
import { VideosTab } from "@/components/admin/VideosTab";
import { DevicesTab } from "@/components/admin/DevicesTab";
import { SessionsTab } from "@/components/admin/SessionsTab";
import { ReportsTab } from "@/components/admin/ReportsTab";
import { UsersTab } from "@/components/admin/UsersTab";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Home, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";

const Admin = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate("/admin-login");
      return;
    }

    console.log("User ID:", session.user.id);
    console.log("User email:", session.user.email);

    const { data: roles, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id);

    console.log("Roles encontrados:", roles);
    console.log("Error ao buscar roles:", error);

    if (!roles || roles.length === 0) {
      toast({
        title: "Acesso negado",
        description: "Você não tem permissão de administrador.",
        variant: "destructive",
      });
      navigate("/");
      return;
    }

    const hasAdminRole = roles.some(r => r.role === "admin" || r.role === "super_admin");
    if (!hasAdminRole) {
      toast({
        title: "Acesso negado",
        description: "Você não tem permissão de administrador.",
        variant: "destructive",
      });
      navigate("/");
      return;
    }

    const hasSuperAdminRole = roles.some(r => r.role === "super_admin");
    console.log("É super admin?", hasSuperAdminRole);
    setIsSuperAdmin(hasSuperAdminRole);
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({
      title: "Logout realizado",
      description: "Até logo!",
    });
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary flex items-center justify-center">
        <p className="text-foreground">Verificando permissões...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-foreground">
            Painel Administrativo
          </h1>
          <div className="flex gap-2">
            <Button
              onClick={() => navigate("/")}
              variant="outline"
              className="gap-2"
            >
              <Home className="w-4 h-4" />
              Menu Principal
            </Button>
            <Button
              onClick={handleLogout}
              variant="ghost"
              size="icon"
              className="opacity-50 hover:opacity-100"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className={`grid w-full ${isSuperAdmin ? 'grid-cols-6' : 'grid-cols-5'} bg-card`}>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="videos">Vídeos</TabsTrigger>
            <TabsTrigger value="devices">Dispositivos</TabsTrigger>
            <TabsTrigger value="sessions">Sessões</TabsTrigger>
            <TabsTrigger value="reports">Relatórios</TabsTrigger>
            {isSuperAdmin && <TabsTrigger value="users">Gerenciar Admins</TabsTrigger>}
          </TabsList>

          <TabsContent value="dashboard" className="space-y-4">
            <DashboardTab />
          </TabsContent>

          <TabsContent value="videos" className="space-y-4">
            <VideosTab isSuperAdmin={isSuperAdmin} />
          </TabsContent>

          <TabsContent value="devices" className="space-y-4">
            <DevicesTab isSuperAdmin={isSuperAdmin} />
          </TabsContent>

          <TabsContent value="sessions" className="space-y-4">
            <SessionsTab isSuperAdmin={isSuperAdmin} />
          </TabsContent>

          <TabsContent value="reports" className="space-y-4">
            <ReportsTab />
          </TabsContent>

          {isSuperAdmin && (
            <TabsContent value="users" className="space-y-4">
              <UsersTab />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;
