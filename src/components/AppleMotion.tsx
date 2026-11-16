import { Variants } from 'motion/react';

export const APPLE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const bentoContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

export const bentoItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 24,
    scale: 0.985,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.55,
      ease: APPLE_EASE,
    },
  },
};

export const sectionHeaderVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 18,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: APPLE_EASE,
    },
  },
};

export const bentoViewport = {
  once: true,
  amount: 0.15,
} as const;
