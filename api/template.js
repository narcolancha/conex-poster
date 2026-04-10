import {
  readTemplatePayload,
  removeTemplatePayload,
  writeTemplatePayload,
} from './_lib/templateStorage.js';

const isTemplateConfig = (value) => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    (typeof value.baseImage === 'string' || value.baseImage === null) &&
    typeof value.width === 'number' &&
    typeof value.height === 'number' &&
    Array.isArray(value.fields)
  );
};

const parseBody = (rawBody) => {
  if (!rawBody) {
    return null;
  }

  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody);
    } catch {
      return null;
    }
  }

  return rawBody;
};

const json = (res, status, payload) => {
  res.status(status).json(payload);
};

export default async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      const rawPayload = await readTemplatePayload();
      if (!rawPayload) {
        return json(res, 404, { ok: false, template: null, message: 'No hay plantilla guardada.' });
      }

      const parsed = JSON.parse(rawPayload);
      if (!isTemplateConfig(parsed)) {
        return json(res, 500, { ok: false, message: 'La plantilla guardada no es válida.' });
      }

      return json(res, 200, { ok: true, template: parsed });
    } catch (error) {
      return json(res, 500, {
        ok: false,
        message: `Error al leer la plantilla: ${error instanceof Error ? error.message : 'desconocido'}`,
      });
    }
  }

  if (req.method === 'POST') {
    const body = parseBody(req.body);
    const template = body?.template ?? body;

    if (!isTemplateConfig(template)) {
      return json(res, 400, { ok: false, message: 'Payload de plantilla inválido.' });
    }

    try {
      const payload = JSON.stringify(template);
      const result = await writeTemplatePayload(payload);
      return json(res, 200, {
        ok: true,
        message:
          result.storage === 'blob'
            ? 'Plantilla guardada en backend (Vercel Blob).'
            : 'Plantilla guardada en backend local.',
      });
    } catch (error) {
      return json(res, 500, {
        ok: false,
        message: `No se pudo guardar en backend: ${error instanceof Error ? error.message : 'desconocido'}`,
      });
    }
  }

  if (req.method === 'DELETE') {
    try {
      await removeTemplatePayload();
      return json(res, 200, { ok: true, message: 'Plantilla eliminada del backend.' });
    } catch {
      return json(res, 500, { ok: false, message: 'No se pudo eliminar la plantilla del backend.' });
    }
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return json(res, 405, { ok: false, message: 'Método no permitido.' });
}
