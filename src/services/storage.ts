import type { PropertyDraft, TemplateConfig } from '../types/template';

const TEMPLATE_STORAGE_KEY = 'inmobiliaria.template.v1';
const DRAFT_STORAGE_PREFIX = 'inmobiliaria.propertyDraft.v1';

export type PersistenceChannel =
  | 'backend+local'
  | 'backend-only'
  | 'local-only'
  | 'none';

export interface TemplateSaveResult {
  ok: boolean;
  message?: string;
  channel: PersistenceChannel;
}

const safeParse = <T>(value: string | null): T | null => {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

const isTemplateConfig = (value: unknown): value is TemplateConfig => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<TemplateConfig>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    (typeof candidate.baseImage === 'string' || candidate.baseImage === null) &&
    typeof candidate.width === 'number' &&
    typeof candidate.height === 'number' &&
    Array.isArray(candidate.fields)
  );
};

const parseApiJson = async <T>(response: Response): Promise<T | null> => {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
};

const isQuotaExceededError = (error: unknown): boolean => {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  );
};

const clearAllDraftsFromStorage = (): void => {
  const keysToDelete: string[] = [];

  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key?.startsWith(DRAFT_STORAGE_PREFIX)) {
      keysToDelete.push(key);
    }
  }

  keysToDelete.forEach((key) => {
    localStorage.removeItem(key);
  });
};

export const saveTemplateToStorage = (template: TemplateConfig): TemplateSaveResult => {
  const serializedTemplate = JSON.stringify(template);

  try {
    localStorage.setItem(TEMPLATE_STORAGE_KEY, serializedTemplate);
    return { ok: true, channel: 'local-only' };
  } catch (error) {
    if (!isQuotaExceededError(error)) {
      return {
        ok: false,
        message: 'No se pudo guardar la plantilla por un error inesperado.',
        channel: 'none',
      };
    }

    // Libera espacio eliminando borradores de propiedades y reintenta una vez.
    clearAllDraftsFromStorage();

    try {
      localStorage.setItem(TEMPLATE_STORAGE_KEY, serializedTemplate);
      return {
        ok: true,
        message: 'Plantilla guardada tras limpiar borradores antiguos.',
        channel: 'local-only',
      };
    } catch {
      return {
        ok: false,
        message:
          'No hay espacio suficiente en el navegador para guardar esta plantilla. Reduce peso de imágenes o limpia almacenamiento.',
        channel: 'none',
      };
    }
  }
};

export const probeTemplateBackend = async (): Promise<boolean> => {
  return true; // Bypass probing serverless, direct fetch is always up
};

export const loadTemplateFromApi = async (): Promise<TemplateConfig | null> => {
  try {
    const directUrl = `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/template.json`;
    const response = await fetch(directUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store'
    });

    if (!response.ok) {
      return null;
    }

    const payload = await parseApiJson<TemplateConfig>(response);
    if (!payload || !isTemplateConfig(payload)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
};

// Supabase Configuration — values come from environment variables
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const SUPABASE_BUCKET = 'template'; // El bucket debe llamarse así y ser público

export const saveTemplateToApi = async (
  template: TemplateConfig,
): Promise<TemplateSaveResult> => {
  try {
    const jsonStr = JSON.stringify(template);
    
    // Subida directa a Supabase
    const response = await fetch(`${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/template.json`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        'x-upsert': 'true' // Permite sobreescribir el archivo si ya existe
      },
      body: jsonStr
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      if (errorData?.statusCode === '404' && errorData?.error === 'Bucket not found') {
        return {
          ok: false,
          message: 'Error: El bucket "templates" no existe en Supabase. Debes crearlo.',
          channel: 'none',
        };
      }
      return {
        ok: false,
        message: `Error guardando en Supabase: ${response.status} ${response.statusText}`,
        channel: 'none',
      };
    }

    return {
      ok: true,
      message: 'Diseño guardado en Supabase al instante.',
      channel: 'backend-only',
    };
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message ? `Error de conexión: ${err.message}` : 'Error al guardar.',
      channel: 'none',
    };
  }
};

export const clearTemplateFromApi = async (): Promise<void> => {
  try {
    // Para limpiar la DB borramos el objeto
    await fetch(`${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/template.json`, {
      method: 'DELETE',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
  } catch {
    // Ignorar si falla
  }
};

export const loadTemplateFromStorage = (): TemplateConfig | null => {
  const rawValue = localStorage.getItem(TEMPLATE_STORAGE_KEY);
  return safeParse<TemplateConfig>(rawValue);
};

export const clearTemplateFromStorage = (): void => {
  localStorage.removeItem(TEMPLATE_STORAGE_KEY);
};

const getDraftStorageKey = (templateId: string): string => {
  return `${DRAFT_STORAGE_PREFIX}.${templateId}`;
};

export const saveDraftToStorage = (draft: PropertyDraft): void => {
  try {
    localStorage.setItem(getDraftStorageKey(draft.templateId), JSON.stringify(draft));
  } catch {
    // Si no hay espacio para borradores, no bloqueamos la app.
  }
};

export const loadDraftFromStorage = (templateId: string): PropertyDraft | null => {
  const rawValue = localStorage.getItem(getDraftStorageKey(templateId));
  return safeParse<PropertyDraft>(rawValue);
};

export const clearDraftFromStorage = (templateId: string): void => {
  localStorage.removeItem(getDraftStorageKey(templateId));
};
