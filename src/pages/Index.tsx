import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Video, Shield } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary p-8">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-5xl font-bold text-foreground">
            Sistema de Anúncios
          </h1>
          <p className="text-xl text-muted-foreground">
            Escolha o modo de acesso
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card 
            className="cursor-pointer transition-all hover:shadow-xl border-2 border-border hover:border-primary bg-card"
            onClick={() => navigate("/driver")}
          >
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-primary rounded-full flex items-center justify-center mb-4">
                <Video className="w-8 h-8 text-primary-foreground" />
              </div>
              <CardTitle className="text-2xl">Motorista</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-muted-foreground">
                Assistir anúncios em modo contínuo
              </p>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer transition-all hover:shadow-xl border-2 border-border hover:border-accent bg-card"
            onClick={() => navigate("/admin-login")}
          >
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-accent rounded-full flex items-center justify-center mb-4">
                <Shield className="w-8 h-8 text-accent-foreground" />
              </div>
              <CardTitle className="text-2xl">Administrador</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-muted-foreground">
                Gerenciar vídeos, dispositivos e relatórios
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Acesso restrito - requer login
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Index;
