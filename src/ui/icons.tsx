const svg = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' } as const;

export const ChevronLeft = () => <svg {...svg} class="flip"><path d="m15 18-6-6 6-6" /></svg>;
export const ChevronRight = () => <svg {...svg} class="flip"><path d="m9 18 6-6-6-6" /></svg>;
export const Download = () => <svg {...svg}><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></svg>;
