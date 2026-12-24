import type { ReactNode } from "react";

import { Icons } from "@/components/app/icons";
import { Button } from "@/components/ui/button";

interface ViewfinderProps {
  active: boolean;
  onStart: () => void;
  onStop: () => void;
  disabled?: boolean;
  hint: string;
  startLabel: string;
  children?: ReactNode;
}

/** Cadre de la caméra, commun au scanner et à l'audit de salle. */
export const Viewfinder = ({ active, onStart, onStop, disabled, hint, startLabel, children }: ViewfinderProps) => (
  <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[hsl(36_10%_10%)] text-white">
    <div id="lecteur-qr" className="absolute inset-0 [&>img]:hidden" />
    {active ? (
      <>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="relative aspect-square h-[58%]">
            {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map(
              (corner) => (
                <span key={corner} className={`absolute h-7 w-7 border-white ${corner}`} />
              ),
            )}
          </div>
        </div>
        <Button size="sm" variant="secondary" className="absolute bottom-3 right-3" onClick={onStop}>
          Arrêter
        </Button>
        {children}
      </>
    ) : (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="max-w-[260px] text-[13px] text-white/70">{hint}</p>
        <Button variant="secondary" onClick={onStart} disabled={disabled}>
          <Icons.camera className="h-4 w-4" />
          {startLabel}
        </Button>
      </div>
    )}
  </div>
);
