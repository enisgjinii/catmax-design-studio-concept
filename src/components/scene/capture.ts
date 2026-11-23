/** Lets non-React code (PDF export) grab the current frame of the 3D view. */
let captureFn: (() => string | null) | null = null;
export const registerCapture = (fn: (() => string | null) | null): void => {
  captureFn = fn;
};
export const captureScene = (): string | null => {
  try {
    return captureFn ? captureFn() : null;
  } catch {
    return null;
  }
};
