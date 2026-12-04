import {
  Blocks,
  Grid3x3,
  Hammer,
  Package,
  Paintbrush,
  Wrench,
  Zap,
} from "lucide-react";

export function CategoryIcon({
  iconName,
  className = "h-5 w-5",
}: {
  iconName?: string | null;
  className?: string;
}) {
  switch (iconName) {
    case "Hammer":
      return <Hammer className={className} />;
    case "Paintbrush":
      return <Paintbrush className={className} />;
    case "Wrench":
      return <Wrench className={className} />;
    case "Zap":
      return <Zap className={className} />;
    case "Blocks":
      return <Blocks className={className} />;
    case "Grid3x3":
      return <Grid3x3 className={className} />;
    default:
      return <Package className={className} />;
  }
}
