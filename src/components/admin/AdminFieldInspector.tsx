import { TEXT_FONT_OPTIONS, TEXT_QUICK_COLORS } from '../../constants/poster';
import type { EditableField, TextAlign } from '../../types/template';

interface AdminFieldInspectorProps {
  field: EditableField | null;
  onUpdate: (fieldId: string, changes: Partial<EditableField>) => void;
  onDelete: (fieldId: string) => void;
}

const alignOptions: TextAlign[] = ['left', 'center', 'right'];

export const AdminFieldInspector = ({
  field,
  onUpdate,
  onDelete,
}: AdminFieldInspectorProps) => {
  if (!field) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
        Selecciona un área para editar sus propiedades.
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl bg-white p-5 shadow-sm shadow-slate-300/70">
      <h3 className="text-sm font-semibold uppercase tracking-[0.1em] text-slate-500">
        Propiedades del campo
      </h3>

      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Nombre visible
        <input
          type="text"
          value={field.name}
          onChange={(event) => {
            onUpdate(field.id, { name: event.target.value });
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-emerald-500"
        />
      </label>

      {field.type === 'TEXT' && (
        <>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Texto por defecto visible
            <input
              type="text"
              value={field.defaultText || ''}
              onChange={(event) => {
                onUpdate(field.id, { defaultText: event.target.value });
              }}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-emerald-500"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Fuente
            <select
              value={field.fontFamily}
              onChange={(event) => {
                onUpdate(field.id, { fontFamily: event.target.value });
              }}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-emerald-500"
            >
              {TEXT_FONT_OPTIONS.map((fontName) => (
                <option key={fontName} value={fontName}>
                  {fontName}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Tamaño de letra (px)
            <input
              type="number"
              min={8}
              max={120}
              value={field.fontSize}
              onChange={(event) => {
                const size = Number(event.target.value);
                onUpdate(field.id, {
                  fontSize: Number.isFinite(size) ? size : field.fontSize,
                });
              }}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-emerald-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Color del texto
            <input
              type="color"
              value={field.color}
              onChange={(event) => {
                onUpdate(field.id, { color: event.target.value });
              }}
              className="h-10 rounded-xl border border-slate-200 p-1"
            />
          </label>

          <div className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Paleta rápida
            <div className="flex gap-2">
              {TEXT_QUICK_COLORS.map((quickColor) => {
                const isActive = field.color.toLowerCase() === quickColor.toLowerCase();

                return (
                  <button
                    key={quickColor}
                    type="button"
                    onClick={() => {
                      onUpdate(field.id, { color: quickColor });
                    }}
                    className={`h-9 w-9 rounded-lg border transition ${
                      isActive
                        ? 'border-emerald-600 ring-2 ring-emerald-200'
                        : 'border-slate-300 hover:border-slate-400'
                    }`}
                    style={{ backgroundColor: quickColor }}
                    aria-label={`Seleccionar color ${quickColor}`}
                    title={quickColor}
                  />
                );
              })}
            </div>
          </div>

          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Alineación
            <select
              value={field.align}
              onChange={(event) => {
                onUpdate(field.id, { align: event.target.value as TextAlign });
              }}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-emerald-500"
            >
              {alignOptions.map((alignOption) => (
                <option key={alignOption} value={alignOption}>
                  {alignOption === 'left' && 'Izquierda'}
                  {alignOption === 'center' && 'Centro'}
                  {alignOption === 'right' && 'Derecha'}
                </option>
              ))}
            </select>
          </label>
        </>
      )}

      {field.type === 'ENERGY_CERT' && (
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Tamaño de letra (px)
          <input
            type="number"
            min={12}
            max={140}
            value={field.fontSize}
            onChange={(event) => {
              const size = Number(event.target.value);
              onUpdate(field.id, {
                fontSize: Number.isFinite(size) ? size : field.fontSize,
              });
            }}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-emerald-500"
          />
        </label>
      )}

      <button
        type="button"
        onClick={() => {
          onDelete(field.id);
        }}
        className="w-full rounded-xl bg-rose-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
      >
        Eliminar campo
      </button>
    </div>
  );
};
