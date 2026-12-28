import net from "node:net";

/** Browsers may try either address for "localhost", so both must be free. */
const LOCAL = ["127.0.0.1", "::1"];

const answers = (host: string, port: number) =>
  new Promise<boolean>((resolve) => {
    const socket = net.connect({ host, port, timeout: 1000 });
    const finish = (result: boolean) => {
      socket.destroy();
      resolve(result);
    };
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });

const canListen = (host: string, port: number) =>
  new Promise<boolean>((resolve) => {
    const server = net.createServer();
    // A computer without IPv6 has no "::1" to take, which is not a conflict.
    server.once("error", (e: NodeJS.ErrnoException) =>
      resolve(e.code === "EADDRNOTAVAIL" || e.code === "EAFNOSUPPORT"),
    );
    server.listen({ host, port, exclusive: true }, () => server.close(() => resolve(true)));
  });

/** Windows can let two programs listen on one port, so this also checks whether anything answers. */
export async function isFree(port: number): Promise<boolean> {
  for (const host of LOCAL) {
    if ((await answers(host, port)) || !(await canListen(host, port))) return false;
  }
  return true;
}

/** The wanted port, or the next free one after it. */
export async function freePort(wanted: number): Promise<number> {
  for (let port = wanted; port < wanted + 20 && port < 65536; port++) {
    if (await isFree(port)) return port;
  }
  throw new Error(
    `Ports ${wanted} to ${wanted + 19} are all in use. Close a program and try again.`,
  );
}

/** True if the program on this address is TuitionOS. */
export async function isTuitionOS(url: string): Promise<boolean> {
  try {
    const response = await fetch(new URL("/login", url), { signal: AbortSignal.timeout(5000) });
    return (await response.text()).includes("<title>Sign in | TuitionOS</title>");
  } catch {
    return false;
  }
}
