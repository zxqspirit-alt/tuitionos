import net from "node:net";
import { afterEach, expect, it } from "vitest";
import { freePort, isFree } from "../../scripts/port";

let server: net.Server | undefined;
afterEach(() => new Promise<void>((done) => (server ? server.close(() => done()) : done())));

it("skips a port that another program uses", async () => {
  server = net.createServer();
  await new Promise<void>((ready) => server!.listen(0, "127.0.0.1", ready));
  const { port } = server.address() as net.AddressInfo;
  expect(await isFree(port)).toBe(false);
  expect(await freePort(port)).toBeGreaterThan(port);
});
