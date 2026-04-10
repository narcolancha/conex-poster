export type FieldType = 'TEXT' | 'IMAGE' | 'ENERGY_CERT' | 'QR';

export type TextAlign = 'left' | 'center' | 'right';

export type EnergyGrade = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export interface EditableFieldBase {
  id: string;
  type: FieldType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextFieldConfig extends EditableFieldBase {
  type: 'TEXT';
  fontFamily: string;
  fontSize: number;
  color: string;
  align: TextAlign;
  defaultText?: string;
}

export interface ImageFieldConfig extends EditableFieldBase {
  type: 'IMAGE';
}

export interface EnergyFieldConfig extends EditableFieldBase {
  type: 'ENERGY_CERT';
  fontSize: number;
}

export interface QrFieldConfig extends EditableFieldBase {
  type: 'QR';
}

export type EditableField =
  | TextFieldConfig
  | ImageFieldConfig
  | EnergyFieldConfig
  | QrFieldConfig;

export interface TemplateConfig {
  id: string;
  name: string;
  baseImage: string | null;
  width: number;
  height: number;
  fields: EditableField[];
  updatedAt: number;
}

export interface PropertyDraft {
  templateId: string;
  textValues: Record<string, string>;
  imageValues: Record<string, string>;
  energyValues: Record<string, EnergyGrade | ''>;
  fontSizeValues?: Record<string, number>;
}
