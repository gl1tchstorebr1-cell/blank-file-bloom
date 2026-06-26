import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { useRouterState } from "@tanstack/react-router";
import { useMemo, type ReactNode } from "react";

export type TransitionVariant =
  | "fade"
  | "slide-left"
  | "slide-right"
  | "slide-up"
  | "slide-down"
  | "zoom-in"
  | "zoom-out"
  | "flip-x"
  | "flip-y"
  | "parallax";

export interface PageTransitionProps {
  children: ReactNode;
  /** Force a specific variant. Defaults to auto-selection based on current route. */
  variant?: TransitionVariant | "auto";
  duration?: number;
  ease?: Transition["ease"];
}

type Phase = { opacity?: number; x?: number; y?: number; scale?: number; rotateX?: number; rotateY?: number };

const VARIANTS: Record<TransitionVariant, { initial: Phase; animate: Phase; exit: Phase }> = {
  fade: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } },
  "slide-left": { initial: { opacity: 0, x: 32 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -32 } },
  "slide-right": { initial: { opacity: 0, x: -32 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: 32 } },
  "slide-up": { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -24 } },
  "slide-down": { initial: { opacity: 0, y: -24 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 24 } },
  "zoom-in": { initial: { opacity: 0, scale: 0.94 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 1.04 } },
  "zoom-out": { initial: { opacity: 0, scale: 1.06 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.96 } },
  "flip-x": { initial: { opacity: 0, rotateX: -12 }, animate: { opacity: 1, rotateX: 0 }, exit: { opacity: 0, rotateX: 12 } },
  "flip-y": { initial: { opacity: 0, rotateY: -12 }, animate: { opacity: 1, rotateY: 0 }, exit: { opacity: 0, rotateY: 12 } },
  parallax: { initial: { opacity: 0, y: 60, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -40, scale: 1.02 } },
};

/** Pick a transition based on the route prefix — keeps each app section feeling distinct. */
function pickVariantForPath(pathname: string): TransitionVariant {
  if (pathname.startsWith("/admin") || pathname.includes("/admin")) return "zoom-in";
  if (pathname.startsWith("/loja")) return "slide-left";
  if (pathname.startsWith("/ajuda")) return "slide-up";
  if (pathname.startsWith("/auth")) return "fade";
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/pedidos") || pathname.startsWith("/keys")) return "parallax";
  return "fade";
}

export function PageTransition({
  children,
  variant = "auto",
  duration = 0.32,
  ease = [0.22, 1, 0.36, 1],
}: PageTransitionProps) {
  const reduce = useReducedMotion();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const active = useMemo<TransitionVariant>(
    () => (variant === "auto" ? pickVariantForPath(pathname) : variant),
    [variant, pathname],
  );

  // Reduced motion → always plain fade, shorter duration. Accessibility-first.
  const v = reduce ? VARIANTS.fade : VARIANTS[active];
  const d = reduce ? 0.15 : duration;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={v.initial}
        animate={v.animate}
        exit={v.exit}
        transition={{ duration: d, ease }}
        style={{
          willChange: "transform, opacity",
          transformOrigin: "center",
          // perspective lets flip-x / flip-y read as 3D rather than skew
          perspective: 1200,
          backfaceVisibility: "hidden",
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
