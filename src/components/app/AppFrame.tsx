import { useEffect, useState, type ElementType, type PropsWithChildren, type ReactNode } from "react";

import { Icons } from "@/components/app/icons";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { isDemo } from "@/integrations/supabase/client";
import { byPoste } from "@/lib/pieces";
import { cn } from "@/lib/utils";
import type { Equipment } from "@/types/equipment";

export type View = "apercu" | "materiel" | "audit" | "scanner" | "ia" | "admin";

export const VIEWS: Record<View, { label: string; icon: ElementType; group: "Parc" | "Contrôle" | "Vous" }> = {
  apercu: { label: "Vue d'ensemble", icon: Icons.overview, group: "Parc" },
  materiel: { label: "Matériel", icon: Icons.computer, group: "Parc" },
  audit: { label: "Audit de salle", icon: Icons.audit, group: "Contrôle" },
  scanner: { label: "Scanner un QR code", icon: Icons.qr, group: "Contrôle" },
  ia: { label: "Reconnaître un appareil", icon: Icons.camera, group: "Contrôle" },
  admin: { label: "Administration", icon: Icons.settings, group: "Vous" },
};

interface AppFrameProps extends PropsWithChildren {
  view: View;
  onView: (view: View) => void;
  counts: Partial<Record<View, number>>;
  equipment: Equipment[];
  onOpen: (item: Equipment) => void;
  email: string;
  isAdmin: boolean;
  onSignOut: () => void;
  action?: ReactNode;
}

export const AppFrame = ({
  view,
  onView,
  counts,
  equipment,
  onOpen,
  email,
  isAdmin,
  onSignOut,
  action,
  children,
}: AppFrameProps) => {
  const [searching, setSearching] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearching((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const views = (Object.keys(VIEWS) as View[]).filter((key) => key !== "admin" || isAdmin);

  const go = (next: View) => {
    onView(next);
    setMenu(false);
    setSearching(false);
  };

  const nav = (
    <div className="flex h-full flex-col p-2.5">
      <div className="flex items-center gap-2.5 rounded-lg border border-sidebar-border/70 bg-card px-2.5 py-2">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-info text-white">
          <Icons.computer className="h-4 w-4" />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[13px] font-semibold">Inventaire</span>
          <span className="block truncate text-xs text-muted-foreground">{isDemo ? "Démonstration" : "BTS CIEL"}</span>
        </span>
      </div>

      <button
        type="button"
        onClick={() => {
          setMenu(false);
          setSearching(true);
        }}
        className="mt-2 flex h-8 items-center gap-2 rounded-lg bg-[hsl(38_22%_85%)] px-2.5 text-[13px] text-muted-foreground hover:text-foreground"
      >
        <Icons.search className="h-3.5 w-3.5" />
        Rechercher
        <kbd className="ml-auto rounded bg-card/70 px-1.5 font-sans text-[11px]">Ctrl K</kbd>
      </button>

      <nav aria-label="Navigation" className="mt-4 space-y-4">
        {(["Parc", "Contrôle", "Vous"] as const).map((group) => {
          const entries = views.filter((key) => VIEWS[key].group === group);
          if (entries.length === 0) return null;

          return (
            <div key={group}>
              <p className="mb-1 px-2.5 text-xs text-muted-foreground">{group}</p>
              {entries.map((key) => {
                const { label, icon: Icon } = VIEWS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    aria-current={key === view ? "page" : undefined}
                    onClick={() => go(key)}
                    className={cn(
                      "flex h-[30px] w-full items-center gap-2.5 rounded-lg border border-transparent px-2.5 text-left text-[13px]",
                      key === view
                        ? "border-sidebar-border/60 bg-sidebar-accent font-medium"
                        : "text-foreground/75 hover:bg-sidebar-accent/60 hover:text-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
                    {counts[key] ? (
                      <span className="ml-auto tabular-nums text-muted-foreground">{counts[key]}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center gap-2.5 px-1.5 pb-0.5">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-card text-[11px] font-semibold uppercase">
          {email.slice(0, 2)}
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[13px]">{email.split("@")[0]}</span>
          <span className="block text-xs text-muted-foreground">{isAdmin ? "Administrateur" : "Technicien"}</span>
        </span>
        <Button variant="ghost" size="icon" className="ml-auto shrink-0" aria-label="Se déconnecter" onClick={onSignOut}>
          <Icons.logout className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh bg-shell">
      <aside className="hidden w-[212px] shrink-0 lg:block">{nav}</aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-card lg:my-2 lg:mr-2 lg:rounded-xl lg:border">
        <header className="flex h-11 shrink-0 items-center gap-2 border-b px-3 lg:px-4">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Ouvrir le menu" onClick={() => setMenu(true)}>
            <Icons.more className="h-4 w-4" />
          </Button>
          <p className="truncate text-[13px] text-muted-foreground">
            {VIEWS[view].group} <span className="mx-1">/</span>
            <span className="font-medium text-foreground">{VIEWS[view].label}</span>
          </p>
          <div className="ml-auto flex shrink-0 items-center gap-2">{action}</div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto p-3 lg:p-4">{children}</main>
      </div>

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="w-[260px] bg-shell p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          {nav}
        </SheetContent>
      </Sheet>

      <CommandDialog open={searching} onOpenChange={setSearching}>
        <CommandInput placeholder="Un poste, un modèle, une page…" />
        <CommandList>
          <CommandEmpty>Aucun résultat.</CommandEmpty>
          <CommandGroup heading="Matériel">
            {[...equipment].sort(byPoste).map((item) => (
              <CommandItem
                key={item.id}
                value={`${item.poste} ${item.marque ?? ""} ${item.modele ?? ""} ${item.numeroSerie ?? ""}`}
                onSelect={() => {
                  setSearching(false);
                  onOpen(item);
                }}
              >
                <span className="w-20 font-medium">{item.poste}</span>
                <span className="text-muted-foreground">
                  {item.marque} {item.modele}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Pages">
            {views.map((key) => (
              <CommandItem key={key} onSelect={() => go(key)}>
                {VIEWS[key].label}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
};
