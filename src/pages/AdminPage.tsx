import { useEffect, useMemo, useState } from 'react';
import { useShallow } from 'zustand/shallow';
import { AdminCanvas } from '../components/admin/AdminCanvas';
import { AdminFieldInspector } from '../components/admin/AdminFieldInspector';
import { ADMIN_PASSWORD } from '../constants/poster';
import { probeTemplateBackend, type PersistenceChannel } from '../services/storage';
import { usePosterStore } from '../store/usePosterStore';
import type { FieldType, TemplateConfig } from '../types/template';
import { fileToDataUrl } from '../utils/file';

const fieldTypeButtons: Array<{ value: FieldType; label: string }> = [
  { value: 'TEXT', label: 'Texto' },
  { value: 'IMAGE', label: 'Imagen' },
  { value: 'QR', label: 'Código QR' },
  { value: 'ENERGY_CERT', label: 'Certificación energética' },
];

const requestAdminAccess = (): boolean => {
  const input = window.prompt('Introduce la contraseña del modo diseñador:', '');
  return input === ADMIN_PASSWORD;
};

export const AdminPage = () => {
  const [createType, setCreateType] = useState<FieldType | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [persistenceChannel, setPersistenceChannel] = useState<PersistenceChannel>('none');
  const [backendCheckDone, setBackendCheckDone] = useState(false);
  const [passwordRequested, setPasswordRequested] = useState(false);

  const {
    adminAccessGranted,
    template,
    selectedFieldId,
    setAdminAccess,
    prepareAdminTemplate,
    setTemplateName,
    setTemplateBaseImage,
    addField,
    updateField,
    removeField,
    setSelectedField,
    saveTemplate,
    replaceTemplate,
    clearTemplate,
  } = usePosterStore(useShallow((state) => ({
    adminAccessGranted: state.adminAccessGranted,
    template: state.template,
    selectedFieldId: state.selectedFieldId,
    setAdminAccess: state.setAdminAccess,
    prepareAdminTemplate: state.prepareAdminTemplate,
    setTemplateName: state.setTemplateName,
    setTemplateBaseImage: state.setTemplateBaseImage,
    addField: state.addField,
    updateField: state.updateField,
    removeField: state.removeField,
    setSelectedField: state.setSelectedField,
    saveTemplate: state.saveTemplate,
    replaceTemplate: state.replaceTemplate,
    clearTemplate: state.clearTemplate,
  })));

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

  useEffect(() => {
    if (adminAccessGranted) {
      if (!template) {
        prepareAdminTemplate();
      }
      return;
    }

    if (passwordRequested) {
      return;
    }

    const isValid = requestAdminAccess();
    setAdminAccess(isValid);
    setPasswordRequested(true);
  }, [
    adminAccessGranted,
    passwordRequested,
    prepareAdminTemplate,
    setAdminAccess,
    template,
  ]);

  useEffect(() => {
    const checkBackend = async () => {
      const isBackendAvailable = await probeTemplateBackend();
      setPersistenceChannel(isBackendAvailable ? 'backend-only' : 'local-only');
      setBackendCheckDone(true);
    };

    void checkBackend();
  }, []);

  const selectedField = useMemo(() => {
    if (!template || !selectedFieldId) {
      return null;
    }

    return template.fields.find((field) => field.id === selectedFieldId) ?? null;
  }, [selectedFieldId, template]);

  const handleBackgroundUpload = async (file?: File) => {
    if (!file) {
      return;
    }

    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      window.alert('Solo se permiten archivos PNG o JPG.');
      return;
    }

    try {
      const imageData = await fileToDataUrl(file);
      setTemplateBaseImage(imageData);
      setStatusMessage('Imagen base cargada correctamente.');
    } catch {
      setStatusMessage('No se pudo procesar la imagen base. Intenta con otro archivo.');
    }
  };

  const handleExportTemplate = () => {
    if (!template) {
      setStatusMessage('No hay plantilla activa para exportar.');
      return;
    }

    const payload = {
      ...template,
      updatedAt: Date.now(),
    };

    const json = JSON.stringify(payload);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `plantilla-cartel-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);

    setStatusMessage('Plantilla exportada. Puedes importarla en otro equipo/red.');
  };

  const downloadEmergencyBackup = () => {
    if (!template) {
      return;
    }

    const payload = {
      ...template,
      updatedAt: Date.now(),
    };

    const json = JSON.stringify(payload);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `respaldo-urgente-plantilla-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportTemplate = async (file?: File) => {
    if (!file) {
      return;
    }

    try {
      const rawJson = await file.text();
      const parsed = JSON.parse(rawJson) as unknown;

      if (!isTemplateConfig(parsed)) {
        setStatusMessage('El archivo no tiene un formato de plantilla válido.');
        return;
      }

      const importResult = await replaceTemplate(parsed);
      if (importResult.ok) {
        setPersistenceChannel(importResult.channel);
        setStatusMessage(importResult.message ?? 'Plantilla importada correctamente.');
        return;
      }

      setStatusMessage(importResult.message ?? 'No se pudo importar la plantilla.');
    } catch {
      setStatusMessage('No se pudo leer el archivo de plantilla.');
    }
  };

  const handleSaveTemplate = async () => {
    const saveResult = await saveTemplate();
    if (saveResult.ok) {
      setPersistenceChannel(saveResult.channel);
      setStatusMessage(saveResult.message ?? 'Plantilla guardada en este navegador.');
      return;
    }

    downloadEmergencyBackup();

    setStatusMessage(
      `${
        saveResult.message ??
        'No se pudo guardar la plantilla. Revisa el espacio disponible del navegador.'
      } Se descargó una copia de seguridad automática en JSON.`,
    );
  };

  const handleClearTemplate = () => {
    const confirmed = window.confirm('¿Seguro que deseas borrar la plantilla guardada?');
    if (!confirmed) {
      return;
    }

    clearTemplate();
    setStatusMessage('Plantilla eliminada. Ya puedes empezar de cero.');
  };

  if (!adminAccessGranted) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
        <div className="w-full max-w-md space-y-4 rounded-3xl bg-white p-8 text-center shadow-lg shadow-slate-300/70">
          <h1 className="font-display text-2xl font-bold text-slate-900">Acceso de diseñador</h1>
          <p className="text-sm text-slate-600">
            Introduce la contraseña correcta para editar el diseño del cartel.
          </p>
          <button
            type="button"
            onClick={() => {
              const isValid = requestAdminAccess();
              setAdminAccess(isValid);
              setPasswordRequested(true);
            }}
            className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Reintentar contraseña
          </button>
        </div>
      </main>
    );
  }

  if (!template) {
    return null;
  }

  const persistenceBadgeClass =
    persistenceChannel === 'backend+local' || persistenceChannel === 'backend-only'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : 'border-amber-200 bg-amber-50 text-amber-800';

  const persistenceText =
    persistenceChannel === 'backend+local'
      ? 'Sincronización activa: backend + navegador local.'
      : persistenceChannel === 'backend-only'
        ? 'Sincronización activa: backend disponible.'
        : persistenceChannel === 'local-only'
          ? 'Solo local: no hay conexión con backend ahora.'
          : 'Sin estado de persistencia disponible todavía.';

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-6 lg:px-8">
      <div className="mx-auto grid max-w-[1500px] gap-5 xl:grid-cols-[360px_1fr]">
        <aside className="space-y-4 rounded-3xl bg-white p-5 shadow-lg shadow-slate-300/70">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-slate-900">Editor de plantilla</h1>
            <p className="text-sm text-slate-500">
              Crea zonas editables para que la inmobiliaria complete los datos sin tocar el diseño.
            </p>
          </div>

          <label className="flex flex-col gap-1.5 text-sm text-slate-700">
            Nombre de la plantilla
            <input
              type="text"
              value={template.name}
              onChange={(event) => {
                setTemplateName(event.target.value);
              }}
              className="rounded-xl border border-slate-200 px-3 py-2 outline-none transition focus:border-emerald-600"
            />
          </label>

          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-700">Imagen base (PNG o JPG)</span>
            <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100">
              Subir imagen de fondo
              <input
                type="file"
                accept="image/png,image/jpeg"
                className="hidden"
                onChange={(event) => {
                  void handleBackgroundUpload(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </label>
            {template.baseImage && (
              <button
                type="button"
                onClick={() => {
                  setTemplateBaseImage(null);
                }}
                className="text-xs font-medium text-rose-600 hover:text-rose-700"
              >
                Quitar imagen base
              </button>
            )}
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-700">Nuevo campo editable</span>
            <div className="grid grid-cols-1 gap-2">
              {fieldTypeButtons.map((button) => {
                const isActive = createType === button.value;

                return (
                  <button
                    key={button.value}
                    type="button"
                    onClick={() => {
                      setCreateType(isActive ? null : button.value);
                    }}
                    className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                      isActive
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {button.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`rounded-xl border px-3 py-2 text-xs font-semibold ${persistenceBadgeClass}`}>
            {backendCheckDone ? persistenceText : 'Comprobando estado de persistencia...'}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                void handleSaveTemplate();
              }}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Guardar plantilla
            </button>
            <button
              type="button"
              onClick={handleClearTemplate}
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              Borrar plantilla
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleExportTemplate}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Exportar plantilla
            </button>
            <label className="flex cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
              Importar plantilla
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(event) => {
                  void handleImportTemplate(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </label>
          </div>

          {statusMessage && <p className="text-xs text-slate-500">{statusMessage}</p>}

          <AdminFieldInspector
            field={selectedField}
            onUpdate={updateField}
            onDelete={removeField}
          />
        </aside>

        <section className="overflow-auto rounded-3xl bg-white p-5 shadow-lg shadow-slate-300/70">
          <AdminCanvas
            template={template}
            createType={createType}
            selectedFieldId={selectedFieldId}
            onSelectField={setSelectedField}
            onCreateField={addField}
            onUpdateField={updateField}
          />
        </section>
      </div>
    </main>
  );
};
