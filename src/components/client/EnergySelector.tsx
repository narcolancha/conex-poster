import { ENERGY_COLORS } from '../../constants/poster';
import type { EnergyGrade } from '../../types/template';

interface EnergySelectorProps {
  value: EnergyGrade | '';
  onChange: (value: EnergyGrade) => void;
}

const grades: EnergyGrade[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

export const EnergySelector = ({ value, onChange }: EnergySelectorProps) => {
  return (
    <div className="grid grid-cols-7 gap-2">
      {grades.map((grade) => {
        const isActive = grade === value;

        return (
          <button
            key={grade}
            type="button"
            onClick={() => {
              onChange(grade);
            }}
            className={`h-10 rounded-lg text-sm font-extrabold transition ${
              isActive
                ? 'scale-105 ring-2 ring-slate-800/50'
                : 'opacity-85 hover:opacity-100'
            }`}
            style={{
              backgroundColor: ENERGY_COLORS[grade],
              color: grade === 'D' ? '#0F172A' : '#FFFFFF',
            }}
            aria-label={`Seleccionar certificación ${grade}`}
          >
            {grade}
          </button>
        );
      })}
    </div>
  );
};
