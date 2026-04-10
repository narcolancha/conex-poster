import { createClient } from '@libsql/client';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const LOCAL_TEMPLATE_PATH = path.join(process.cwd(), '.data', 'template.json');

const getTursoClient = () => {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (url && authToken) {
    return createClient({
      url,
      authToken,
    });
  }

  return null;
};

const ensureLocalDirectory = async () => {
  const directory = path.dirname(LOCAL_TEMPLATE_PATH);
  await fs.mkdir(directory, { recursive: true });
};

const initTable = async (client) => {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL
    )
  `);
};

export const readTemplatePayload = async () => {
  const client = getTursoClient();

  if (client) {
    try {
      await initTable(client);
      const result = await client.execute({
        sql: "SELECT payload FROM templates WHERE id = 'global'",
        args: []
      });
      if (result.rows.length > 0) {
        return result.rows[0].payload;
      }
      return null;
    } catch (e) {
      console.error('Turso read error:', e);
      return null;
    }
  }

  try {
    return await fs.readFile(LOCAL_TEMPLATE_PATH, 'utf8');
  } catch {
    return null;
  }
};

export const writeTemplatePayload = async (payload) => {
  const client = getTursoClient();

  if (client) {
    try {
      await initTable(client);
      await client.execute({
        sql: "INSERT INTO templates (id, payload) VALUES ('global', ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload",
        args: [payload]
      });
      return { storage: 'turso' };
    } catch (e) {
      console.error('Turso write error:', e);
      throw new Error('No se pudo guardar en Turso');
    }
  }

  await ensureLocalDirectory();
  await fs.writeFile(LOCAL_TEMPLATE_PATH, payload, 'utf8');
  return { storage: 'local-file' };
};

export const removeTemplatePayload = async () => {
  const client = getTursoClient();

  if (client) {
    try {
      await initTable(client);
      await client.execute({
        sql: "DELETE FROM templates WHERE id = 'global'",
        args: []
      });
    } catch (e) {
      console.error('Turso delete error:', e);
    }
    return;
  }

  try {
    await fs.rm(LOCAL_TEMPLATE_PATH, { force: true });
  } catch {
    // Si no existe, no hacemos nada.
  }
};
