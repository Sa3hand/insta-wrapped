/** True on devices with a mouse or trackpad. Phones and tablets get the one-button start screen. */
export const hasMouse = (): boolean => typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;
