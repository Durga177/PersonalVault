import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { env } from '../../config/env.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');

const localDriver = {
  name: 'local',
  async put(key, buffer) {
    const p = path.join(root, key);
    await fs.promises.mkdir(path.dirname(p), { recursive: true });
    await fs.promises.writeFile(p, buffer);
  },
  async stream(key) {
    const p = path.join(root, key);
    await fs.promises.access(p);
    return fs.createReadStream(p);
  },
  async remove(key) {
    await fs.promises.rm(path.join(root, key), { force: true });
  },
};

let r2Driver = null;
async function getR2() {
  if (r2Driver) return r2Driver;
  const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = await import('@aws-sdk/client-s3');
  const c = env.storage.r2;
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${c.accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey },
  });
  r2Driver = {
    name: 'r2',
    async put(key, buffer, mime) {
      await client.send(new PutObjectCommand({ Bucket: c.bucket, Key: key, Body: buffer, ContentType: mime }));
    },
    async stream(key) {
      const out = await client.send(new GetObjectCommand({ Bucket: c.bucket, Key: key }));
      return out.Body; // Node Readable
    },
    async remove(key) {
      await client.send(new DeleteObjectCommand({ Bucket: c.bucket, Key: key }));
    },
  };
  return r2Driver;
}

export const getDriver = async () => (env.storage.driver === 'r2' ? getR2() : localDriver);
export const driverNameFor = (file) => file.provider;
export async function driverByName(name) {
  return name === 'r2' ? getR2() : localDriver;
}
// Opaque, unguessable object key namespaced per user.
export const newKey = (userId, ext) => `${userId}/${crypto.randomUUID()}${ext}`;
