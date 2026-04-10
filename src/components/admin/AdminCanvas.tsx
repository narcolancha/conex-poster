import { useMemo, useRef, useState } from 'react';
import { Rnd } from 'react-rnd';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../../constants/poster';
import type { EditableField, FieldType, TemplateConfig } from '../../types/template';
import { PosterCanvas } from '../poster/PosterCanvas';

interface AdminCanvasProps {
  template: TemplateConfig;
  createType: FieldType | null;
  selectedFieldId: string | null;
  onSelectField: (fieldId: string | null) => void;
  onCreateField: (field: EditableField) => void;
  onUpdateField: (id: string, updates: Partial<EditableField>) => void;
}

interface Point {
  x: number;
  y: number;
}

const createFieldByType = (
  type: FieldType,
  template: TemplateConfig,
  x: number,
  y: number,
  width: number,
  height: number,
): EditableField => {
  const index = template.fields.filter((field) => field.type === type).length + 1;

  if (type === 'TEXT') {
    return {
      id: crypto.randomUUID(),
      type,
      name: `Texto ${index}`,
      x,
      y,
      width,
      height,
      fontFamily: 'Inter',
      fontSize: 34,
      color: '#E4B75E',
      align: 'center',
    };
  }

  if (type === 'IMAGE') {
    return {
      id: crypto.randomUUID(),
      type,
      name: `Foto ${index}`,
      x,
      y,
      width,
      height,
    };
  }

  if (type === 'QR') {
    return {
      id: crypto.randomUUID(),
      type,
      name: `Código QR ${index}`,
      x,
      y,
      width,
      height,
    };
  }

  return {
    id: crypto.randomUUID(),
    type,
    name: `Certificación ${index}`,
    x,
    y,
    width,
    height,
    fontSize: 44,
  };
};

const clampPoint = (value: number, max: number): number => {
  return Math.min(Math.max(value, 0), max);
};

export const AdminCanvas = ({
  template,
  createType,
  selectedFieldId,
  onSelectField,
  onCreateField,
  onUpdateField,
}: AdminCanvasProps) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  const [currentPoint, setCurrentPoint] = useState<Point | null>(null);

  const draftRect = useMemo(() => {
    if (!startPoint || !currentPoint) {
      return null;
    }

    const x = Math.min(startPoint.x, currentPoint.x);
    const y = Math.min(startPoint.y, currentPoint.y);
    const width = Math.abs(currentPoint.x - startPoint.x);
    const height = Math.abs(currentPoint.y - startPoint.y);

    return { x, y, width, height };
  }, [currentPoint, startPoint]);

  const getRelativePoint = (event: React.MouseEvent<HTMLDivElement>): Point | null => {
    const element = canvasRef.current;
    if (!element) {
      return null;
    }

    const rect = element.getBoundingClientRect();
    return {
      x: clampPoint(event.clientX - rect.left, CANVAS_WIDTH),
      y: clampPoint(event.clientY - rect.top, CANVAS_HEIGHT),
    };
  };

  const startDrawing = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!createType) {
      onSelectField(null);
      return;
    }

    const point = getRelativePoint(event);
    if (!point) {
      return;
    }

    setStartPoint(point);
    setCurrentPoint(point);
  };

  const updateDrawing = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!startPoint) {
      return;
    }

    const point = getRelativePoint(event);
    if (!point) {
      return;
    }

    setCurrentPoint(point);
  };

  const finishDrawing = () => {
    if (!createType || !draftRect) {
      setStartPoint(null);
      setCurrentPoint(null);
      return;
    }

    // Evita crear campos diminutos por clicks accidentales.
    if (draftRect.width < 12 || draftRect.height < 12) {
      setStartPoint(null);
      setCurrentPoint(null);
      return;
    }

    const field = createFieldByType(
      createType,
      template,
      draftRect.x,
      draftRect.y,
      draftRect.width,
      draftRect.height,
    );

    onCreateField(field);
    setStartPoint(null);
    setCurrentPoint(null);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        {createType
          ? 'Haz click y arrastra para crear el área editable.'
          : 'Selecciona un tipo de campo para empezar a dibujar.'}
      </p>
      <div
        ref={canvasRef}
        className="relative w-fit"
        onMouseDown={startDrawing}
        onMouseMove={updateDrawing}
        onMouseUp={finishDrawing}
        onMouseLeave={finishDrawing}
      >
        <PosterCanvas
          template={template}
          textValues={{}}
          imageValues={{}}
          energyValues={{}}
        />

        <div className="absolute inset-0 pointer-events-none">
          {template.fields.map((field) => {
            const isSelected = field.id === selectedFieldId;

            return (
              <Rnd
                key={field.id}
                bounds="parent"
                size={{ width: field.width, height: field.height }}
                position={{ x: field.x, y: field.y }}
                onDragStart={(e) => {
                  e.stopPropagation();
                  onSelectField(field.id);
                }}
                onDragStop={(_e, d) => {
                  onUpdateField(field.id, { x: d.x, y: d.y });
                }}
                onResizeStart={(e) => {
                  e.stopPropagation();
                  onSelectField(field.id);
                }}
                onResizeStop={(_e, _direction, ref, _delta, position) => {
                  onUpdateField(field.id, {
                    width: parseInt(ref.style.width, 10),
                    height: parseInt(ref.style.height, 10),
                    x: position.x,
                    y: position.y,
                  });
                }}
                className={`border text-left transition pointer-events-auto ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-400/15 z-10'
                    : 'border-emerald-500/70 bg-emerald-400/5 hover:border-emerald-500 z-0'
                }`}
              >
                <div
                  className="size-full cursor-move"
                  onMouseDown={(event) => {
                    event.stopPropagation();
                  }}
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectField(field.id);
                  }}
                />
                <span className="absolute -top-6 left-0 whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                  {field.name}
                </span>
              </Rnd>
            );
          })}

          {draftRect && (
            <div
              className="absolute border-2 border-dashed border-emerald-700 bg-emerald-400/10"
              style={{
                left: draftRect.x,
                top: draftRect.y,
                width: draftRect.width,
                height: draftRect.height,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
