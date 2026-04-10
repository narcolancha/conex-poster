import { useShallow } from 'zustand/shallow';
import { ClientFormPanel } from '../components/client/ClientFormPanel';
import { PosterCanvas } from '../components/poster/PosterCanvas';
import { usePosterStore } from '../store/usePosterStore';
import { exportarCartel } from '../utils/exportPoster';

export const ClientPage = () => {
  const {
    clientTemplate,
    usingDemoTemplate,
    textValues,
    imageValues,
    energyValues,
    fontSizeValues,
    setTextValue,
    setImageValue,
    setEnergyValue,
    setFontSizeValue,
    newProperty,
  } = usePosterStore(useShallow((state) => ({
    clientTemplate: state.clientTemplate,
    usingDemoTemplate: state.usingDemoTemplate,
    textValues: state.textValues,
    imageValues: state.imageValues,
    energyValues: state.energyValues,
    fontSizeValues: state.fontSizeValues,
    setTextValue: state.setTextValue,
    setImageValue: state.setImageValue,
    setEnergyValue: state.setEnergyValue,
    setFontSizeValue: state.setFontSizeValue,
    newProperty: state.newProperty,
  })));

  if (!clientTemplate) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F5F5] p-6">
        <p className="rounded-2xl bg-white px-6 py-5 text-base text-slate-700 shadow-sm shadow-slate-300">
          Plantilla no configurada. Contacta con tu diseñador.
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F5F5] px-3 py-4 md:px-5 md:py-6">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-5 xl:flex-row">
        <aside className="w-full rounded-3xl bg-white p-5 shadow-lg shadow-slate-300/70 xl:w-[300px] xl:min-w-[300px]">
          <div className="mb-5">
            <h1 className="font-display text-2xl font-bold text-slate-900">Completa tu cartel</h1>
            <p className="mt-1 text-sm text-slate-500">
              Rellena los datos y revisa el resultado al instante.
            </p>
          </div>

          {usingDemoTemplate && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Plantilla no configurada. Contacta con tu diseñador.
            </div>
          )}

          <ClientFormPanel
            template={clientTemplate}
            textValues={textValues}
            imageValues={imageValues}
            energyValues={energyValues}
            fontSizeValues={fontSizeValues}
            onTextChange={setTextValue}
            onImageChange={setImageValue}
            onEnergyChange={setEnergyValue}
            onFontSizeChange={setFontSizeValue}
          />

          <div className="mt-6 space-y-2">
            <button
              type="button"
              onClick={() => {
                void exportarCartel();
              }}
              className="w-full rounded-xl bg-[#16A34A] px-4 py-3 text-base font-bold text-white transition hover:bg-[#15803D]"
            >
              Descargar cartel
            </button>
            <button
              type="button"
              onClick={newProperty}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Nueva propiedad
            </button>
          </div>
        </aside>

        <section className="flex-1 overflow-auto rounded-3xl bg-white p-3 shadow-lg shadow-slate-300/70 md:p-4">
          <div className="mx-auto w-fit rounded-2xl bg-slate-200/50 p-3 md:p-4">
            <PosterCanvas
              canvasId="cartel-canvas"
              template={clientTemplate}
              textValues={textValues}
              imageValues={imageValues}
              energyValues={energyValues}
              fontSizeValues={fontSizeValues}
            />
          </div>
        </section>
      </div>
    </main>
  );
};
