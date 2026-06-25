import logoAsset from "@/assets/gl1tch-logo.png.asset.json";
import { cn } from "@/lib/utils";

interface BrandLogoProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: number;
  showAdmin?: boolean;
}

export function BrandLogo({ size = 32, showAdmin = false, className, ...rest }: BrandLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)} {...rest}>
      <img
        src={logoAsset.url}
        alt="Gl1tch Store"
        width={size}
        height={size}
        className="object-contain"
        style={{ width: size, height: size }}
      />
      {showAdmin && (
        <span className="font-display text-primary text-sm font-extrabold align-top">ADMIN</span>
      )}
    </span>
  );
}
