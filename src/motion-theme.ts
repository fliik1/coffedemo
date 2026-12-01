export const motionTheme = {
  ease: [0.4, 0, 0.2, 1] as const,
  quick: 0.15,
  standard: 0.4,
  slow: 0.55,
  wordStagger: 0.065,
  swipeSpring: { type: 'spring' as const, stiffness: 300, damping: 35 },
};
