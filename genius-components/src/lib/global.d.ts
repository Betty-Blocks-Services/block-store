export {};

declare global {
  interface Window {
    Babel: {
      transform: (
        code: string,
        options: Record<string, unknown>,
      ) => { code: string };
    };
  }
}
