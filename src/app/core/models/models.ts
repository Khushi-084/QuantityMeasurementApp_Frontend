// ─── Auth Models ──────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignupRequest {
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  username: string;
  email: string;
  role: string;
  expiresAt: string;
}

export interface UserResponse {
  id: number;
  username: string;
  email: string;
  role: string;
  createdAt: string;
}

// ─── API Wrapper ──────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// ─── Quantity Models ──────────────────────────────────────────────────────────

export type MeasurementCategory = 'LENGTH' | 'WEIGHT' | 'VOLUME' | 'TEMPERATURE';
export type OperationType = 'COMPARE' | 'CONVERT' | 'ADD' | 'SUBTRACT' | 'DIVIDE';

export interface QuantityDTO {
  value: number;
  unitName: string;
  category: MeasurementCategory;
}

export interface QuantityInputDTO {
  thisQuantityDTO: QuantityDTO;
  thatQuantityDTO: QuantityDTO;
}

export interface ConvertRequestDTO {
  thisQuantityDTO: QuantityDTO;
  targetUnit: string;
}

export interface QuantityMeasurementDTO {
  id?: number;
  operationType: OperationType;
  measurementCategory: MeasurementCategory;
  operand1Value?: number;
  operand1Unit?: string;
  operand2Value?: number;
  operand2Unit?: string;
  resultValue?: number;
  resultUnit?: string;
  hasError: boolean;
  errorMessage?: string;
  createdAt?: string;
}

// ─── Unit Definitions ─────────────────────────────────────────────────────────

export interface UnitDef {
  name: string;
  label: string;
  abbr: string;
}

export const UNITS: Record<MeasurementCategory, UnitDef[]> = {
  LENGTH: [
    { name: 'FEET',        label: 'Feet',        abbr: 'ft'  },
    { name: 'INCHES',      label: 'Inches',       abbr: 'in'  },
    { name: 'YARD',        label: 'Yard',         abbr: 'yd'  },
    { name: 'CENTIMETERS', label: 'Centimeter',   abbr: 'cm'  },
  ],
  WEIGHT: [
    { name: 'KILOGRAM',    label: 'Kilogram',     abbr: 'kg'  },
    { name: 'GRAM',        label: 'Gram',         abbr: 'g'   },
    { name: 'POUND',       label: 'Pound',        abbr: 'lb'  },
  ],
  VOLUME: [
    { name: 'LITRE',       label: 'Litre',        abbr: 'L'   },
    { name: 'MILLILITRE',  label: 'Millilitre',   abbr: 'mL'  },
    { name: 'GALLON',      label: 'Gallon',       abbr: 'gal' },
  ],
  TEMPERATURE: [
    { name: 'CELSIUS',     label: 'Celsius',      abbr: '°C'  },
    { name: 'FAHRENHEIT',  label: 'Fahrenheit',   abbr: '°F'  },
    { name: 'KELVIN',      label: 'Kelvin',       abbr: 'K'   },
  ]
};

// ─── Activity ─────────────────────────────────────────────────────────────────

export interface Activity {
  text: string;
  cat: MeasurementCategory;
  time: Date;
}
