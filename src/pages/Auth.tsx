import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";

import { Icons } from "@/components/app/icons";
import { PageShell } from "@/components/app/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/hooks/useAuth";

const authSchema = z.object({
  email: z.string().trim().email({ message: "Email invalide" }),
  password: z.string().min(6, { message: "Le mot de passe doit contenir au moins 6 caractères" }),
});

const Auth = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { signIn, signUp, user } = useAuth();

  useEffect(() => {
    if (user) {
      navigate("/");
    }
  }, [navigate, user]);

  const validateForm = () => {
    try {
      authSchema.parse({ email, password });
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Erreur de validation",
          description: error.errors[0].message,
          variant: "destructive",
        });
      }

      return false;
    }
  };

  const handleSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);

    if (error) {
      toast({
        title: "Erreur de connexion",
        description: error.message === "Invalid login credentials" ? "Email ou mot de passe incorrect" : error.message,
        variant: "destructive",
      });
      return;
    }

    navigate("/");
  };

  const handleSignUp = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    const { error } = await signUp(email, password);
    setLoading(false);

    if (error) {
      if (error.message.includes("already registered")) {
        toast({
          title: "Compte existant",
          description: "Cet e-mail est déjà enregistré. Connectez-vous avec ce compte.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Erreur d'inscription",
          description: error.message,
          variant: "destructive",
        });
      }
      return;
    }

    toast({
      title: "Compte créé",
      description: "Vous pouvez maintenant accéder à l'application.",
    });
    navigate("/");
  };

  return (
    <PageShell className="grid place-items-center">
      <main className="w-full max-w-[360px] rounded-xl border bg-card p-6">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-info text-white">
          <Icons.computer className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">{creating ? "Créer un compte" : "Se connecter"}</h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">Inventaire du matériel, BTS CIEL</p>

        <form onSubmit={creating ? handleSignUp : handleSignIn} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={loading}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Mot de passe</Label>
            <Input
              id="password"
              type="password"
              autoComplete={creating ? "new-password" : "current-password"}
              placeholder={creating ? "6 caractères au minimum" : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={loading}
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Un instant…" : creating ? "Créer le compte" : "Se connecter"}
          </Button>
        </form>

        <button
          type="button"
          className="mt-4 text-[13px] text-muted-foreground hover:text-foreground"
          onClick={() => setCreating((value) => !value)}
        >
          {creating ? "J'ai déjà un compte" : "Créer un compte"}
        </button>
      </main>
    </PageShell>
  );
};

export default Auth;
