import type { ChangeEvent } from 'react';
import { toDataURL } from 'qrcode';
import { fileToDataUrl } from '../../utils/file';
import { EnergySelector } from './EnergySelector';
import type { EnergyGrade, TemplateConfig } from '../../types/template';

interface ClientFormPanelProps {
  template: TemplateConfig;
  textValues: Record<string, string>;
  imageValues: Record<string, string>;
  energyValues: Record<string, EnergyGrade | ''>;
  fontSizeValues?: Record<string, number>;
  onTextChange: (fieldId: string, value: string) => void;
  onImageChange: (fieldId: string, value: string) => void;
  onEnergyChange: (fieldId: string, value: EnergyGrade) => void;
  onFontSizeChange?: (fieldId: string, value: number) => void;
}

const sortedFields = (template: TemplateConfig) => {
  return [...template.fields].sort((firstField, secondField) => {
    if (firstField.y === secondField.y) {
      return firstField.x - secondField.x;
    }

    return firstField.y - secondField.y;
  });
};

export const ClientFormPanel = ({
  template,
  textValues,
  imageValues,
  energyValues,
  fontSizeValues = {},
  onTextChange,
  onImageChange,
  onEnergyChange,
  onFontSizeChange,
}: ClientFormPanelProps) => {
  const handleImageUpload =
    (fieldId: string) => async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) {
        return;
      }

      if (!['image/png', 'image/jpeg'].includes(file.type)) {
        window.alert('Solo se permiten imágenes PNG o JPG.');
        return;
      }

      const dataUrl = await fileToDataUrl(file);
      onImageChange(fieldId, dataUrl);
      event.target.value = '';
    };

  const handleQrChange = (fieldId: string) => async (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    onTextChange(fieldId, value);

    if (!value.trim()) {
      onImageChange(fieldId, '');
      return;
    }

    try {
      // Se genera en cliente para no depender de servicios externos.
      const qrDataUrl = await toDataURL(value, {
        width: 1200,
        margin: 1,
      });
      onImageChange(fieldId, qrDataUrl);
    } catch {
      onImageChange(fieldId, '');
    }
  };

  return (
    <div className="space-y-4">
      {sortedFields(template).map((field) => {
        if (field.type === 'TEXT') {
          const value = textValues[field.id] ?? '';
          const isLongField = field.height > 64;
          const currentFontSize = fontSizeValues[field.id] ?? field.fontSize;

          return (
            <div key={field.id} className="flex flex-col gap-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3">
              <label className="flex flex-col gap-1.5 text-sm text-slate-700">
                <span className="font-semibold text-slate-800">{field.name}</span>
                {isLongField ? (
                  <textarea
                    rows={3}
                    value={value}
                    onChange={(event) => {
                      onTextChange(field.id, event.target.value);
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2 outline-none transition focus:border-emerald-600 bg-white"
                    placeholder="Escribe aquí"
                  />
                ) : (
                  <input
                    type="text"
                    value={value}
                    onChange={(event) => {
                      onTextChange(field.id, event.target.value);
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2 outline-none transition focus:border-emerald-600 bg-white"
                    placeholder="Escribe aquí"
                  />
                )}
              </label>
              
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Tamaño fuente: {currentFontSize}px</span>
                <div className="flex gap-1">
                  <button 
                    type="button"
                    onClick={() => onFontSizeChange?.(field.id, Math.max(8, currentFontSize - 2))}
                    className="flex h-6 w-6 items-center justify-center rounded bg-slate-200 hover:bg-slate-300 font-bold transition"
                  >
                    -
                  </button>
                  <button 
                    type="button"
                    onClick={() => onFontSizeChange?.(field.id, Math.min(200, currentFontSize + 2))}
                    className="flex h-6 w-6 items-center justify-center rounded bg-slate-200 hover:bg-slate-300 font-bold transition"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          );
        }

        if (field.type === 'IMAGE') {
          return (
            <div key={field.id} className="flex flex-col gap-2 text-sm text-slate-700">
              <span className="font-semibold text-slate-800">{field.name}</span>
              <label className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-700 transition hover:bg-slate-100">
                Subir foto
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleImageUpload(field.id)}
                  className="hidden"
                />
              </label>
              {imageValues[field.id] && (
                <img
                  src={imageValues[field.id]}
                  alt={`Vista previa de ${field.name}`}
                  className="h-20 w-full rounded-xl object-cover"
                />
              )}
              <span className="text-xs text-slate-400">PNG o JPG. Se actualiza al instante.</span>
            </div>
          );
        }

        if (field.type === 'QR') {
          const qrValue = textValues[field.id] ?? '';

          return (
            <div key={field.id} className="space-y-2 text-sm text-slate-700">
              <span className="font-semibold text-slate-800">{field.name}</span>
              <input
                type="text"
                value={qrValue}
                onChange={handleQrChange(field.id)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none transition focus:border-emerald-600"
                placeholder="Pega aquí la URL del inmueble"
              />
              <span className="text-xs text-slate-400">
                El código QR se genera automáticamente con esta URL.
              </span>
            </div>
          );
        }

        return (
          <div key={field.id} className="space-y-2 text-sm text-slate-700">
            <span className="font-semibold text-slate-800">{field.name}</span>
            <EnergySelector
              value={energyValues[field.id] ?? ''}
              onChange={(value) => {
                onEnergyChange(field.id, value);
              }}
            />
          </div>
        );
      })}
    </div>
  );
};
