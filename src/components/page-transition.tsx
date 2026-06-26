import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

export type TransitionVariant = "fade" | "slide-left" | "slide-right" | "slide-up" | "slide-down" | "zoom" | "flip-x" | "flip-y";

export interface PageTransitionProps {
  children: ReactNode;
  variant?: TransitionVariant;
  duration?: number;
  ease?: Transition["ease"];
}

const VARIANTS: Record<TransitionVariant, { initial: Record<string, number>; animate: Record<string, number>; exit: Record<string, number> }> = {
  fade: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } },
  "slide-left": { initial: { opacity: 0, x: 32 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -32 } },
  "slide-right": { initial: { opacity: 0, x: -32 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: 32 } },
  "slide-up": { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -24 } },
  "slide-down": { initial: { opacity: 0, y: -24 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 24 } },
  zoom: { initial: { opacity: 0, scale: 0.96 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 1.02 } },
  "flip-x": { initial: { opacity: 0, rotateX: -12 }, animate: { opacity: 1, rotateX: 0 }, exit: { opacity: 0, rotateX: 12 } },
  "flip-y": { initial: { opacity: 0, rotateY: -12 }, animate: { opacity: 1, rotateY: 0 }, exit: { opacity: 0, rotateY: 12 } },
};

export function PageTransition({ children, variant = "fade", duration = 0.32, ease = [0.22, 1, 0.36, 1] }: PageTransitionProps) {
  const reduce = useReducedMotion();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const v = reduce ? VARIANTS.fade : VARIANTS[variant];

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={v.initial}
        animate={v.animate}
        exit={v.exit}
        transition={{ duration: reduce ? 0.15 : duration, ease }}
        style={{ willChange: "transform, opacity", transformOrigin: "center" }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
