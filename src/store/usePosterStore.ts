import { create } from 'zustand';
import type {
  EditableField,
  EnergyGrade,
  PropertyDraft,
  TemplateConfig,
} from '../types/template';
import {
  clearTemplateFromApi,
  clearDraftFromStorage,
  clearTemplateFromStorage,
  loadTemplateFromApi,
  loadDraftFromStorage,
  loadTemplateFromStorage,
  saveTemplateToApi,
  saveDraftToStorage,
  saveTemplateToStorage,
  type TemplateSaveResult,
} from '../services/storage';
import { createDemoTemplate, createEmptyTemplate } from '../utils/demoTemplate';

interface PosterState {
  adminAccessGranted: boolean;
  template: TemplateConfig | null;
  clientTemplate: TemplateConfig | null;
  usingDemoTemplate: boolean;
  selectedFieldId: string | null;
  textValues: Record<string, string>;
  imageValues: Record<string, string>;
  energyValues: Record<string, EnergyGrade | ''>;
  fontSizeValues: Record<string, number>;
  initializeApp: () => Promise<void>;
  setAdminAccess: (accessGranted: boolean) => void;
  prepareAdminTemplate: () => void;
  setTemplateName: (name: string) => void;
  setTemplateBaseImage: (baseImage: string | null) => void;
  addField: (field: EditableField) => void;
  updateField: (fieldId: string, changes: Partial<EditableField>) => void;
  removeField: (fieldId: string) => void;
  setSelectedField: (fieldId: string | null) => void;
  saveTemplate: () => Promise<TemplateSaveResult>;
  replaceTemplate: (template: TemplateConfig) => Promise<TemplateSaveResult>;
  clearTemplate: () => void;
  setTextValue: (fieldId: string, value: string) => void;
  setImageValue: (fieldId: string, value: string) => void;
  setEnergyValue: (fieldId: string, value: EnergyGrade | '') => void;
  setFontSizeValue: (fieldId: string, value: number) => void;
  newProperty: () => void;
}

const emptyDraftValues = {
  textValues: {},
  imageValues: {},
  energyValues: {},
  fontSizeValues: {},
};

const resolveDraftValues = (
  templateId: string,
): Pick<PosterState, 'textValues' | 'imageValues' | 'energyValues' | 'fontSizeValues'> => {
  const draft = loadDraftFromStorage(templateId);

  if (!draft) {
    return emptyDraftValues;
  }

  return {
    textValues: draft.textValues,
    imageValues: draft.imageValues,
    energyValues: draft.energyValues,
    fontSizeValues: draft.fontSizeValues || {},
  };
};

export const usePosterStore = create<PosterState>((set, get) => {
  // Guarda automaticamente el borrador visible en la vista de la inmobiliaria.
  const persistDraft = () => {
    const { clientTemplate, textValues, imageValues, energyValues, fontSizeValues } = get();

    if (!clientTemplate) {
      return;
    }

    const draft: PropertyDraft = {
      templateId: clientTemplate.id,
      textValues,
      imageValues,
      energyValues,
      fontSizeValues,
    };

    saveDraftToStorage(draft);
  };

  return {
    adminAccessGranted: false,
    template: null,
    clientTemplate: null,
    usingDemoTemplate: false,
    selectedFieldId: null,
    textValues: {},
    imageValues: {},
    energyValues: {},
    fontSizeValues: {},

    initializeApp: async () => {
      const storedTemplate = loadTemplateFromStorage();

      if (storedTemplate) {
        set({
          template: storedTemplate,
          clientTemplate: storedTemplate,
          usingDemoTemplate: false,
          ...resolveDraftValues(storedTemplate.id),
        });
      } else {
        const demoTemplate = createDemoTemplate();

        set({
          template: null,
          clientTemplate: demoTemplate,
          usingDemoTemplate: true,
          ...resolveDraftValues(demoTemplate.id),
        });
      }

      const remoteTemplate = await loadTemplateFromApi();
      if (!remoteTemplate) {
        return;
      }

      const localSave = saveTemplateToStorage(remoteTemplate);
      if (!localSave.ok) {
        // Si falla el cache local, seguimos mostrando la versión remota.
      }

      set({
        template: remoteTemplate,
        clientTemplate: remoteTemplate,
        usingDemoTemplate: false,
        ...resolveDraftValues(remoteTemplate.id),
      });
    },

    setAdminAccess: (accessGranted) => {
      set({ adminAccessGranted: accessGranted });
    },

    prepareAdminTemplate: () => {
      const { template } = get();

      if (template) {
        return;
      }

      set({
        template: createEmptyTemplate(),
        selectedFieldId: null,
      });
    },

    setTemplateName: (name) => {
      set((state) => {
        if (!state.template) {
          return state;
        }

        return {
          template: {
            ...state.template,
            name,
            updatedAt: Date.now(),
          },
        };
      });
    },

    setTemplateBaseImage: (baseImage) => {
      set((state) => {
        if (!state.template) {
          return state;
        }

        return {
          template: {
            ...state.template,
            baseImage,
            updatedAt: Date.now(),
          },
        };
      });
    },

    addField: (field) => {
      set((state) => {
        if (!state.template) {
          return state;
        }

        return {
          template: {
            ...state.template,
            fields: [...state.template.fields, field],
            updatedAt: Date.now(),
          },
          selectedFieldId: field.id,
        };
      });
    },

    updateField: (fieldId, changes) => {
      set((state) => {
        if (!state.template) {
          return state;
        }

        return {
          template: {
            ...state.template,
            fields: state.template.fields.map((field) => {
              if (field.id !== fieldId) {
                return field;
              }

              return {
                ...field,
                ...changes,
              } as EditableField;
            }),
            updatedAt: Date.now(),
          },
        };
      });
    },

    removeField: (fieldId) => {
      set((state) => {
        if (!state.template) {
          return state;
        }

        const updatedText = { ...state.textValues };
        const updatedImage = { ...state.imageValues };
        const updatedEnergy = { ...state.energyValues };

        delete updatedText[fieldId];
        delete updatedImage[fieldId];
        delete updatedEnergy[fieldId];

        return {
          template: {
            ...state.template,
            fields: state.template.fields.filter((field) => field.id !== fieldId),
            updatedAt: Date.now(),
          },
          textValues: updatedText,
          imageValues: updatedImage,
          energyValues: updatedEnergy,
          selectedFieldId: state.selectedFieldId === fieldId ? null : state.selectedFieldId,
        };
      });

      persistDraft();
    },

    setSelectedField: (fieldId) => {
      set({ selectedFieldId: fieldId });
    },

    saveTemplate: async () => {
      const { template } = get();

      if (!template) {
        return {
          ok: false,
          message: 'No hay plantilla activa para guardar.',
          channel: 'none',
        };
      }

      const updatedTemplate: TemplateConfig = {
        ...template,
        updatedAt: Date.now(),
      };

      const remoteResult = await saveTemplateToApi(updatedTemplate);
      const saveResult = saveTemplateToStorage(updatedTemplate);

      if (!remoteResult.ok && !saveResult.ok) {
        return {
          ok: false,
          message:
            remoteResult.message ?? saveResult.message ?? 'No se pudo guardar la plantilla.',
          channel: 'none',
        };
      }

      set({
        template: updatedTemplate,
        clientTemplate: updatedTemplate,
        usingDemoTemplate: false,
        ...resolveDraftValues(updatedTemplate.id),
      });

      if (remoteResult.ok && saveResult.ok) {
        return {
          ok: true,
          message: remoteResult.message ?? 'Plantilla guardada en backend y en navegador.',
          channel: 'backend+local',
        };
      }

      if (remoteResult.ok) {
        return {
          ok: true,
          message:
            remoteResult.message ??
            'Plantilla guardada en backend. El cache local no se pudo actualizar.',
          channel: 'backend-only',
        };
      }

      console.error('Remote save failed:', remoteResult.message);
      return {
        ok: true,
        message:
          'Plantilla guardada en este navegador. No se pudo sincronizar con el backend ahora. Error: ' + remoteResult.message,
        channel: 'local-only',
      };
    },

    replaceTemplate: async (externalTemplate) => {
      const normalizedTemplate: TemplateConfig = {
        ...externalTemplate,
        updatedAt: Date.now(),
      };

      // Update the state immediately so the user can see their work, even if saving fails
      set({
        template: normalizedTemplate,
        clientTemplate: normalizedTemplate,
        usingDemoTemplate: false,
        selectedFieldId: null,
        ...resolveDraftValues(normalizedTemplate.id),
      });

      const remoteResult = await saveTemplateToApi(normalizedTemplate);
      const saveResult = saveTemplateToStorage(normalizedTemplate);

      if (!remoteResult.ok && !saveResult.ok) {
        return {
          ok: false,
          message:
            remoteResult.message ?? saveResult.message ?? 'No se pudo importar la plantilla.',
          channel: 'none',
        };
      }

      if (remoteResult.ok && saveResult.ok) {
        return {
          ok: true,
          message:
            remoteResult.message ?? 'Plantilla importada y sincronizada en backend.',
          channel: 'backend+local',
        };
      }

      if (remoteResult.ok) {
        return {
          ok: true,
          message:
            remoteResult.message ?? 'Plantilla importada en backend. Cache local no disponible.',
          channel: 'backend-only',
        };
      }

      return {
        ok: true,
        message:
          'Plantilla importada localmente. No se pudo sincronizar con backend en este momento.',
        channel: 'local-only',
      };
    },

    clearTemplate: () => {
      const clientTemplateId = get().clientTemplate?.id;
      if (clientTemplateId) {
        clearDraftFromStorage(clientTemplateId);
      }

      clearTemplateFromStorage();
      void clearTemplateFromApi();

      const demoTemplate = createDemoTemplate();
      set({
        template: null,
        clientTemplate: demoTemplate,
        usingDemoTemplate: true,
        selectedFieldId: null,
        ...resolveDraftValues(demoTemplate.id),
      });
    },

    setTextValue: (fieldId, value) => {
      set((state) => ({
        textValues: {
          ...state.textValues,
          [fieldId]: value,
        },
      }));
      persistDraft();
    },

    setImageValue: (fieldId, value) => {
      set((state) => ({
        imageValues: {
          ...state.imageValues,
          [fieldId]: value,
        },
      }));
      persistDraft();
    },

    setEnergyValue: (fieldId, value) => {
      set((state) => ({
        energyValues: {
          ...state.energyValues,
          [fieldId]: value,
        },
      }));
      persistDraft();
    },

    setFontSizeValue: (fieldId, value) => {
      set((state) => ({
        fontSizeValues: {
          ...state.fontSizeValues,
          [fieldId]: value,
        },
      }));
      persistDraft();
    },

    newProperty: () => {
      const activeTemplateId = get().clientTemplate?.id;

      if (activeTemplateId) {
        clearDraftFromStorage(activeTemplateId);
      }

      set({
        ...emptyDraftValues,
      });
    },
  };
});
