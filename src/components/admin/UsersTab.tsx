import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Trash2, UserPlus, Shield } from "lucide-react";
import { z } from "zod";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const emailSchema = z.string().email({ message: "Email inválido" }).max(255);
const passwordSchema = z.string().min(6, { message: "Senha deve ter no mínimo 6 caracteres" }).max(100);

interface UserRole {
  id: string;
  user_id: string;
  role: string;
  created_at: string;
}

export const UsersTab = () => {
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminRole, setNewAdminRole] = useState<"admin" | "super_admin">("admin");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchUserRoles();
  }, []);

  const fetchUserRoles = async () => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("*")
        .order("created_at", { ascending: false});

      if (error) throw error;
      setUserRoles(data || []);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar usuários",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdmin = async () => {
    try {
      setAdding(true);
      
      // Validar email
      const emailValidation = emailSchema.safeParse(newAdminEmail.trim());
      if (!emailValidation.success) {
        toast({
          title: "Email inválido",
          description: emailValidation.error.errors[0].message,
          variant: "destructive",
        });
        return;
      }

      // Validar senha
      const passwordValidation = passwordSchema.safeParse(newAdminPassword);
      if (!passwordValidation.success) {
        toast({
          title: "Senha inválida",
          description: passwordValidation.error.errors[0].message,
          variant: "destructive",
        });
        return;
      }

      // Criar usuário
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: emailValidation.data,
        password: passwordValidation.data,
        options: {
          emailRedirectTo: `${window.location.origin}/admin-login`
        }
      });

      if (signUpError) throw signUpError;
      if (!authData.user) throw new Error("Erro ao criar usuário");

      // Adicionar role(s)
      const rolesToInsert = newAdminRole === "super_admin" 
        ? [
            { user_id: authData.user.id, role: "admin" as const },
            { user_id: authData.user.id, role: "super_admin" as const }
          ]
        : [{ user_id: authData.user.id, role: "admin" as const }];

      const { error: roleError } = await supabase
        .from("user_roles")
        .insert(rolesToInsert);

      if (roleError) throw roleError;

      toast({
        title: "Sucesso!",
        description: `${newAdminRole === "super_admin" ? "Super Admin" : "Admin"} criado com sucesso`,
      });

      setNewAdminEmail("");
      setNewAdminPassword("");
      setNewAdminRole("admin");
      fetchUserRoles();
    } catch (error: any) {
      toast({
        title: "Erro ao criar admin",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveUser = async (userId: string) => {
    if (!confirm("Tem certeza que deseja remover todos os roles deste usuário?")) return;

    try {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", userId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Usuário removido",
      });

      fetchUserRoles();
    } catch (error: any) {
      toast({
        title: "Erro ao remover usuário",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // Agrupar roles por user_id
  const groupedUsers = userRoles.reduce((acc, role) => {
    if (!acc[role.user_id]) {
      acc[role.user_id] = {
        user_id: role.user_id,
        roles: [],
        created_at: role.created_at
      };
    }
    acc[role.user_id].roles.push(role.role);
    return acc;
  }, {} as Record<string, { user_id: string; roles: string[]; created_at: string }>);

  const users = Object.values(groupedUsers);

  if (loading) {
    return <div className="text-center p-8">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Criar Novo Administrador
          </CardTitle>
          <CardDescription>
            Crie um novo usuário com permissões administrativas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <Input
              type="email"
              placeholder="admin@exemplo.com"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              maxLength={255}
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Senha</label>
            <Input
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={newAdminPassword}
              onChange={(e) => setNewAdminPassword(e.target.value)}
              maxLength={100}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Tipo de Permissão</label>
            <Select value={newAdminRole} onValueChange={(value: "admin" | "super_admin") => setNewAdminRole(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">
                  <div className="flex flex-col items-start">
                    <span className="font-medium">Admin</span>
                    <span className="text-xs text-muted-foreground">Apenas visualização</span>
                  </div>
                </SelectItem>
                <SelectItem value="super_admin">
                  <div className="flex flex-col items-start">
                    <span className="font-medium">Super Admin</span>
                    <span className="text-xs text-muted-foreground">Acesso completo + gerenciar admins</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {newAdminRole === "admin" 
                ? "⚠️ Admin só pode visualizar dados, não pode adicionar, editar ou excluir"
                : "✓ Super Admin tem acesso total e pode gerenciar outros administradores"}
            </p>
          </div>

          <Button
            onClick={handleAddAdmin}
            disabled={adding || !newAdminEmail.trim() || !newAdminPassword.trim()}
            className="w-full"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            {adding ? "Criando..." : "Criar Administrador"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Administradores Cadastrados</CardTitle>
          <CardDescription>
            Gerenciar permissões de administradores
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User ID</TableHead>
                <TableHead>Permissões</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    Nenhum administrador cadastrado
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                  <TableRow key={user.user_id}>
                    <TableCell className="font-mono text-xs">
                      {user.user_id.substring(0, 8)}...
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {user.roles.includes("super_admin") && (
                          <Badge variant="default" className="bg-primary">
                            Super Admin
                          </Badge>
                        )}
                        {user.roles.includes("admin") && !user.roles.includes("super_admin") && (
                          <Badge variant="secondary">
                            Admin
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {new Date(user.created_at).toLocaleDateString("pt-BR")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleRemoveUser(user.user_id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
