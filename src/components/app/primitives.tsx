import type { ElementType, PropsWithChildren, ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Icons } from "@/components/app/icons";
import { getPieces, type PieceState } from "@/lib/pieces";
import { cn } from "@/lib/utils";
import type { Equipment } from "@/types/equipment";

/** Page sans barre latérale : connexion, erreurs, administration ouverte seule. */
export const PageShell = ({ children, className }: PropsWithChildren<{ className?: string }>) => (
  <div className={cn("min-h-screen bg-shell p-4 md:p-6", className)}>{children}</div>
);

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  icon?: ElementType;
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export const PageHeader = ({ title, description, actions, className }: PageHeaderProps) => (
  <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
    <div>
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      {description ? <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p> : null}
    </div>
    {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
  </div>
);

export type Tone = "default" | "success" | "warning" | "danger" | "info";

const toneText: Record<Tone, string> = {
  default: "text-foreground",
  success: "text-success",
  warning: "text-warning",
  danger: "text-destructive",
  info: "text-info",
};

interface StatProps {
  title: string;
  value: ReactNode;
  unit?: string;
  detail: ReactNode;
  tone?: Tone;
  chart?: ReactNode;
  className?: string;
  onClick?: () => void;
}

export const Stat = ({ title, value, unit, detail, tone = "default", chart, className, onClick }: StatProps) => {
  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "flex min-h-[92px] flex-col rounded-lg border px-3 py-2.5 text-left",
        onClick && "transition-colors hover:border-foreground/25 hover:bg-secondary/50",
        className,
      )}
    >
      <span className="text-[13px] text-foreground/80">{title}</span>
      <span className={cn("mt-0.5 text-xl font-semibold tabular-nums leading-tight tracking-tight", toneText[tone])}>
        {value}
        {unit ? <span className="ml-0.5 text-xs font-medium">{unit}</span> : null}
      </span>
      <span className="mt-0.5 text-xs text-muted-foreground">{detail}</span>
      {chart ? <span className="mt-auto block pt-2.5">{chart}</span> : null}
    </Tag>
  );
};

/** Compatibilité avec l'espace admin. */
export const MetricCard = ({
  title,
  value,
  description,
  tone,
}: {
  title: string;
  value: number | string;
  description: string;
  icon?: ElementType;
  tone?: Tone;
}) => <Stat title={title} value={value} detail={description} tone={tone} />;

export const SplitBar = ({ parts }: { parts: { value: number; className: string }[] }) => (
  <span className="flex h-1.5 gap-0.5" aria-hidden>
    {parts
      .filter((part) => part.value > 0)
      .map((part, index) => (
        <span key={index} className={cn("rounded-full", part.className)} style={{ flexGrow: part.value, flexBasis: 0 }} />
      ))}
  </span>
);

export const Bars = ({ values, labels }: { values: number[]; labels: string[] }) => {
  const max = Math.max(1, ...values);

  return (
    <span className="flex h-7 items-end gap-1">
      {values.map((value, index) => (
        <span
          key={labels[index]}
          title={`${labels[index]} : ${value}`}
          className={cn("flex-1 rounded-[2px]", index === values.length - 1 ? "bg-foreground" : "bg-input")}
          style={{ height: `${Math.max(8, (value / max) * 100)}%` }}
        />
      ))}
    </span>
  );
};

interface SectionPanelProps extends PropsWithChildren {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export const SectionPanel = ({ title, description, action, className, children }: SectionPanelProps) => (
  <section className={cn("rounded-lg border bg-card", className)}>
    <header className="flex flex-col gap-3 px-4 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </header>
    <div className="p-4">{children}</div>
  </section>
);

export const DenseToolbar = ({ children, className }: PropsWithChildren<{ className?: string }>) => (
  <div className={cn("flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between", className)}>{children}</div>
);

interface EmptyStatePanelProps {
  icon: ElementType;
  title: string;
  description: string;
  action?: ReactNode;
}

export const EmptyStatePanel = ({ icon: Icon, title, description, action }: EmptyStatePanelProps) => (
  <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
    <Icon className="h-6 w-6 text-muted-foreground" />
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-[13px] text-muted-foreground">{description}</p>
    </div>
    {action}
  </div>
);

export const SurfaceBadge = ({ children, className }: PropsWithChildren<{ className?: string }>) => (
  <Badge variant="outline" className={cn("font-medium text-muted-foreground", className)}>
    {children}
  </Badge>
);

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
}

export const Segmented = <T extends string>({ label, value, options, onChange }: SegmentedProps<T>) => (
  <div role="group" aria-label={label} className="flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-muted p-0.5">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={cn(
          "whitespace-nowrap rounded-md px-2.5 py-1 text-[13px]",
          option.value === value ? "bg-card font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
        )}
      >
        {option.label}
        {option.count !== undefined ? (
          <span className="ml-1.5 tabular-nums text-muted-foreground">{option.count}</span>
        ) : null}
      </button>
    ))}
  </div>
);

const etats = {
  OK: { label: "En service", className: "status-ok", icon: Icons.check },
  Panne: { label: "En panne", className: "status-warning", icon: Icons.warning },
  HS: { label: "Hors service", className: "status-danger", icon: Icons.close },
} as const;

export const EtatBadge = ({ etat }: { etat: Equipment["etat"] }) => {
  const { label, className, icon: Icon } = etats[etat] ?? etats.OK;

  return (
    <Badge variant="outline" className={cn("whitespace-nowrap py-0.5 pl-1.5 pr-2 font-medium", className)}>
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  );
};

const pieceClass: Record<PieceState, string> = {
  present: "bg-secondary text-foreground/80",
  absent: "border border-dashed border-destructive/70 text-destructive",
  inconnu: "border border-dashed border-input text-muted-foreground/60",
};

/** Les six pièces relevées en ouvrant un PC : pleine si elle y est, en pointillés sinon. */
export const PieceStrip = ({ item, className }: { item: Equipment; className?: string }) => {
  const pieces = getPieces(item);
  if (pieces.length === 0) return <span className="text-muted-foreground">—</span>;

  return (
    <span className={cn("inline-flex gap-1", className)}>
      {pieces.map((piece) => {
        const Icon = Icons[piece.key];
        const text = `${piece.label} : ${piece.value}`;

        return (
          <span
            key={piece.key}
            title={text}
            className={cn("inline-flex h-6 w-6 items-center justify-center rounded-[5px]", pieceClass[piece.state])}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden />
            <span className="sr-only">{text}</span>
          </span>
        );
      })}
    </span>
  );
};
