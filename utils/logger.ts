const PREFIX = "[WorkdayAI]";

export function log(message: string, ...args: unknown[]): void {
  console.log(`${PREFIX} ${message}`, ...args);
}

export function warn(message: string, ...args: unknown[]): void {
  console.warn(`${PREFIX} ${message}`, ...args);
}

export function error(message: string, ...args: unknown[]): void {
  console.error(`${PREFIX} ${message}`, ...args);
}

export function formatLog(message: string): string {
  const ts = new Date().toISOString().slice(11, 19);
  return `${ts} ${message}`;
}
