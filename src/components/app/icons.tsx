import {
  Activity,
  AppWindow,
  ArrowRight,
  BadgeCheck,
  Calendar,
  Camera,
  Check,
  CheckCircle,
  ClipboardCheck,
  Clock,
  Computer,
  Cpu,
  Cube,
  Database,
  Download,
  DotsGrid3x3,
  EditPencil,
  Eye,
  EyeClosed,
  ClockRotateRight,
  HardDrive,
  MediaImage,
  Key,
  Lock,
  LogOut,
  Mail,
  NavArrowLeft,
  NavArrowRight,
  Network,
  Plus,
  Position,
  Printer,
  QrCode,
  RefreshCircle,
  Search,
  Settings,
  Sparks,
  TextSquare,
  Trash,
  Upload,
  User,
  Group,
  ViewGrid,
  WarningTriangle,
  XmarkCircle,
} from "iconoir-react";
import { MemoryStick, Plug } from "lucide-react";

import { cn } from "@/lib/utils";

export const Icons = {
  activity: Activity,
  arrow: ArrowRight,
  audit: ClipboardCheck,
  overview: ViewGrid,
  computer: Computer,
  room: Position,
  printer: Printer,
  spark: Sparks,
  processeur: Cpu,
  ram: MemoryStick,
  disque: HardDrive,
  alimentation: Plug,
  systeme: AppWindow,
  reseau: Network,
  admin: BadgeCheck,
  badge: BadgeCheck,
  calendar: Calendar,
  camera: Camera,
  check: CheckCircle,
  tick: Check,
  close: XmarkCircle,
  clock: Clock,
  cpu: Cpu,
  cube: Cube,
  database: Database,
  download: Download,
  edit: EditPencil,
  eye: Eye,
  eyeClosed: EyeClosed,
  history: ClockRotateRight,
  image: MediaImage,
  inventory: Computer,
  key: Key,
  lock: Lock,
  logout: LogOut,
  mail: Mail,
  more: DotsGrid3x3,
  next: NavArrowRight,
  notes: TextSquare,
  plus: Plus,
  previous: NavArrowLeft,
  qr: QrCode,
  refresh: RefreshCircle,
  search: Search,
  settings: Settings,
  trash: Trash,
  upload: Upload,
  user: User,
  users: Group,
  warning: WarningTriangle,
} as const;

export type AppIconName = keyof typeof Icons;

interface IconBadgeProps {
  className?: string;
  iconClassName?: string;
  icon: AppIconName;
}

export const IconBadge = ({ className, iconClassName, icon }: IconBadgeProps) => {
  const Icon = Icons[icon];

  return (
    <span
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg border bg-card text-foreground",
        className,
      )}
    >
      <Icon className={cn("h-4 w-4", iconClassName)} />
    </span>
  );
};
