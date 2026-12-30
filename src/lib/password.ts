import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const N = 2 ** 16;
const derive = (password: string, salt: Buffer) => new Promise<Buffer>((resolve, reject) =>
  scrypt(password.normalize("NFKC"), salt, 32, { N, maxmem: 256 * N * 8 },
    (error, key) => (error ? reject(error) : resolve(key))));

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

export async function checkPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":").map((s) => Buffer.from(s, "hex"));
  return timingSafeEqual(await derive(password, salt), hash);
}
