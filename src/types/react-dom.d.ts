// The project has no @types/react-dom; this is the only part it uses.
declare module "react-dom" {
  export function flushSync<T>(change: () => T): T;
}
