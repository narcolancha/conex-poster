import type { CSSProperties } from 'react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, ENERGY_COLORS } from '../../constants/poster';
import type { EnergyGrade, TemplateConfig } from '../../types/template';

interface PosterCanvasProps {
  template: TemplateConfig;
  textValues: Record<string, string>;
  imageValues: Record<string, string>;
  energyValues: Record<string, EnergyGrade | ''>;
  fontSizeValues?: Record<string, number>;
  canvasId?: string;
  className?: string;
}

const justifyByAlign = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
} as const;

const getEnergyTextColor = (grade: EnergyGrade): string => {
  return grade === 'D' ? '#0F172A' : '#FFFFFF';
};

export const PosterCanvas = ({
  template,
  textValues,
  imageValues,
  energyValues,
  fontSizeValues = {},
  canvasId,
  className,
}: PosterCanvasProps) => {
  return (
    <div
      id={canvasId}
      className={`relative overflow-hidden bg-transparent shadow-xl shadow-slate-300/70 ${className ?? ''}`}
      style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
    >
      {template.baseImage ? (
        <img
          src={template.baseImage}
          alt="Base del cartel"
          className="absolute inset-0 h-full w-full object-fill"
          draggable={false}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, #ffffff 0%, #eceff1 44%, #dee2e6 100%)',
          }}
        />
      )}

      {template.fields.map((field) => {
        const baseStyle: CSSProperties = {
          position: 'absolute',
          left: field.x,
          top: field.y,
          width: field.width,
          height: field.height,
        };

        if (field.type === 'TEXT') {
          const value = textValues[field.id]?.trim() || field.defaultText || '';
          const customFontSize = fontSizeValues[field.id];
          const style: CSSProperties = {
            ...baseStyle,
            display: 'flex',
            alignItems: 'center',
            justifyContent: justifyByAlign[field.align],
            textAlign: field.align,
            fontFamily: 'Inter, sans-serif',
            fontWeight: 600,
            fontSize: `${customFontSize ?? field.fontSize}px`,
            color: field.color,
            lineHeight: 1.05,
            whiteSpace: 'pre-wrap',
            overflow: 'hidden',
            padding: '0 8px',
          };

          return (
            <div key={field.id} style={style}>
              {value}
            </div>
          );
        }

        if (field.type === 'IMAGE') {
          const imageSrc = imageValues[field.id];

          return (
            <div key={field.id} style={baseStyle} className="overflow-hidden rounded-sm bg-slate-100">
              {imageSrc ? (
                <img
                  src={imageSrc}
                  alt={field.name}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center border border-dashed border-slate-300 text-center text-xs font-semibold text-slate-400">
                  {field.name}
                </div>
              )}
            </div>
          );
        }

        if (field.type === 'QR') {
          const qrSrc = imageValues[field.id];

          return (
            <div key={field.id} style={baseStyle} className="overflow-hidden rounded-sm bg-white p-2">
              {qrSrc ? (
                <img
                  src={qrSrc}
                  alt={field.name}
                  className="h-full w-full object-contain"
                  draggable={false}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center border border-dashed border-slate-300 text-center text-xs font-semibold text-slate-400">
                  {field.name}
                </div>
              )}
            </div>
          );
        }

        const grade = energyValues[field.id] || '';
        
        // Si no hay grado seleccionado, hacemos el rectángulo 100% transparente
        const backgroundColor = grade ? ENERGY_COLORS[grade] : 'transparent';
        const textColor = grade ? getEnergyTextColor(grade) : 'transparent';

        // Escala vertical dividida en 7 slots para A, B, C, D, E, F, G
        const grades: EnergyGrade[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
        const gradeIndex = grades.indexOf(grade as EnergyGrade);
        const slotHeight = field.height / 7;
        
        const isSelected = gradeIndex !== -1;
        const computedTop = isSelected ? field.y + gradeIndex * slotHeight : field.y;
        const computedHeight = isSelected ? slotHeight : field.height;

        return (
          <div
            key={field.id}
            style={{
              ...baseStyle,
              top: computedTop,
              height: computedHeight,
              backgroundColor,
              color: textColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 600,
              fontSize: `${field.fontSize}px`,
              fontFamily: 'Inter, sans-serif',
              borderRadius: '2px',
            }}
          >
            {grade || ''}
          </div>
        );
      })}

      <div
        className="canvas-border-overlay pointer-events-none absolute inset-0"
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          boxShadow: 'inset 0 0 0 1px rgba(148, 163, 184, 0.4)',
        }}
      />
    </div>
  );
};
