import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      position="bottom-right"
      offset={20}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast pointer-events-auto flex items-center gap-3 rounded-xl border border-border/60 bg-background/80 px-4 py-3 text-foreground shadow-2xl backdrop-blur-xl backdrop-saturate-150 ring-1 ring-white/5",
          title: "text-sm font-semibold",
          description: "text-xs text-muted-foreground",
          icon: "text-primary",
          success:
            "group-[.toaster]:border-emerald-500/30 group-[.toaster]:[&_[data-icon]]:text-emerald-400",
          error:
            "group-[.toaster]:border-red-500/30 group-[.toaster]:[&_[data-icon]]:text-red-400",
          warning:
            "group-[.toaster]:border-amber-500/30 group-[.toaster]:[&_[data-icon]]:text-amber-400",
          info: "group-[.toaster]:border-sky-500/30 group-[.toaster]:[&_[data-icon]]:text-sky-400",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground group-[.toast]:rounded-md",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground group-[.toast]:rounded-md",
          closeButton:
            "group-[.toast]:bg-background group-[.toast]:border-border group-[.toast]:text-muted-foreground hover:group-[.toast]:text-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
