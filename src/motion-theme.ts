export const motionTheme = {
  ease: [0.4, 0, 0.2, 1] as const,
  quick: 0.15,
  standard: 0.4,
  slow: 0.55,
  wordStagger: 0.065,
  revealStagger: 0.09,
  swipeSpring: { type: 'spring' as const, stiffness: 300, damping: 35 },
  reveal: {
    hidden: { opacity: 0, transform: 'translateY(16px)' },
    visible: { opacity: 1, transform: 'translateY(0px)', transition: { duration: 0.48, ease: [0.23, 1, 0.32, 1] as const } },
  },
  group: { visible: { transition: { staggerChildren: 0.09 } } },
};
