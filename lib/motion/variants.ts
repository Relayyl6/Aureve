import type { Variants } from "motion/react";
import { dur, ease, stagger } from "./tokens";

export const revealVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: dur.md, ease: ease.outExpo },
  },
};

export const reducedRevealVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: dur.xs, ease: ease.linear },
  },
};

export const maskLineContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: stagger.words },
  },
};

export const maskLineItemVariants: Variants = {
  hidden: { opacity: 0, y: "105%" },
  visible: {
    opacity: 1,
    y: "0%",
    transition: { duration: dur.md, ease: ease.outExpo },
  },
};

export const archRevealVariants: Variants = {
  hidden: {
    clipPath: "inset(100% 0% 0% 0% round 999px 999px 0 0)",
    opacity: 0.4,
  },
  visible: {
    clipPath: "inset(0% 0% 0% 0% round 999px 999px 0 0)",
    opacity: 1,
    transition: { duration: dur.lg, ease: ease.inOutQuart },
  },
};
