/** Shared media queries and feature checks. */
export const motionOK = matchMedia('(prefers-reduced-motion: no-preference)');
export const wide = matchMedia('(width >= 62rem)');

/** Scroll-driven animations, including the animation-range check that filters out partial support. */
export const supportsViewTimeline = (): boolean =>
  CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
export const supportsScrollTimeline = (): boolean => CSS.supports('animation-timeline: scroll()');
