import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../env";

/** Private file storage. Files are never public; every read goes through a permission check first. */
export interface FileStorage {
  put(orgId: string, id: string, data: Buffer): Promise<void>;
  get(orgId: string, id: string): Promise<Buffer>;
}

const UUID = /^[0-9a-f-]{36}$/;

const localStorage: FileStorage = {
  async put(orgId, id, data) {
    const file = locate(orgId, id);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, data);
  },
  get: (orgId, id) => fs.readFile(locate(orgId, id)),
};

function locate(orgId: string, id: string): string {
  if (!UUID.test(orgId) || !UUID.test(id)) throw new Error("Invalid storage key");
  return path.join(env.dataDir, "files", orgId, id);
}

/** Only the local adapter exists in P0. A cloud adapter would be chosen here. */
export const storage: FileStorage = localStorage;
