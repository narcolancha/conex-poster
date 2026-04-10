import { del, list, put } from '@vercel/blob';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const BLOB_TEMPLATE_PATH = 'inmobiliaria/template.json';
const LOCAL_TEMPLATE_PATH = path.join(process.cwd(), '.data', 'template.json');

export const getBlobToken = () => {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return process.env.BLOB_READ_WRITE_TOKEN;
  }

  // Soporte para nombres prefijados cuando hay múltiples Blob stores conectados.
  for (const [key, value] of Object.entries(process.env)) {
    if (key.endsWith('BLOB_READ_WRITE_TOKEN') && typeof value === 'string' && value.length > 0) {
      return value;
    }
  }

  return null;
};

const hasBlobStorage = () => {
  return Boolean(getBlobToken());
};

const ensureLocalDirectory = async () => {
  const directory = path.dirname(LOCAL_TEMPLATE_PATH);
  await fs.mkdir(directory, { recursive: true });
};

const loadFromBlob = async () => {
  const token = getBlobToken();
  const result = await list({
    prefix: BLOB_TEMPLATE_PATH,
    limit: 1,
    ...(token ? { token } : {}),
  });
  const latestBlob = result.blobs[0];

  if (!latestBlob) {
    return null;
  }

  const response = await fetch(latestBlob.url, { cache: 'no-store' });
  if (!response.ok) {
    return null;
  }

  return response.text();
};

const saveToBlob = async (payload) => {
  const token = getBlobToken();
  const existing = await list({
    prefix: BLOB_TEMPLATE_PATH,
    limit: 20,
    ...(token ? { token } : {}),
  });
  if (existing.blobs.length > 0) {
    await del(existing.blobs.map((blob) => blob.url), {
      ...(token ? { token } : {}),
    });
  }

  await put(BLOB_TEMPLATE_PATH, payload, {
    access: 'public',
    addRandomSuffix: false,
    contentType: 'application/json',
    ...(token ? { token } : {}),
  });
};

export const readTemplatePayload = async () => {
  if (hasBlobStorage()) {
    return loadFromBlob();
  }

  try {
    return await fs.readFile(LOCAL_TEMPLATE_PATH, 'utf8');
  } catch {
    return null;
  }
};

export const writeTemplatePayload = async (payload) => {
  if (hasBlobStorage()) {
    await saveToBlob(payload);
    return { storage: 'blob' };
  }

  await ensureLocalDirectory();
  await fs.writeFile(LOCAL_TEMPLATE_PATH, payload, 'utf8');
  return { storage: 'local-file' };
};

export const removeTemplatePayload = async () => {
  if (hasBlobStorage()) {
    const token = getBlobToken();
    const existing = await list({
      prefix: BLOB_TEMPLATE_PATH,
      limit: 20,
      ...(token ? { token } : {}),
    });
    if (existing.blobs.length > 0) {
      await del(existing.blobs.map((blob) => blob.url), {
        ...(token ? { token } : {}),
      });
    }
    return;
  }

  try {
    await fs.rm(LOCAL_TEMPLATE_PATH, { force: true });
  } catch {
    // Si no existe, no hacemos nada.
  }
};
