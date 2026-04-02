// ─── Unit Definitions ──────────────────────────────────────────────────────
// Unit names MUST exactly match the backend resolver strings (case-insensitive,
// but we send uppercase to be safe).
// Source: QuantityMeasurementServiceImpl.cs ResolveLengthUnit / ResolveWeightUnit / etc.

const UNITS = {
  LENGTH: [
    { name: 'FEET',       label: 'Feet',        abbr: 'ft',  desc: 'Imperial foot' },
    { name: 'INCHES',     label: 'Inches',       abbr: 'in',  desc: '12 inches = 1 foot' },
    { name: 'YARD',       label: 'Yard',         abbr: 'yd',  desc: '3 feet = 1 yard' },
    { name: 'CENTIMETERS', label: 'Centimeter',   abbr: 'cm',  desc: 'Metric' },
  ],
  WEIGHT: [
    { name: 'KILOGRAM',   label: 'Kilogram',     abbr: 'kg',  desc: 'Base metric weight' },
    { name: 'GRAM',       label: 'Gram',         abbr: 'g',   desc: '1000g = 1kg' },
    { name: 'POUND',      label: 'Pound',        abbr: 'lb',  desc: 'Imperial weight' },
  ],
  VOLUME: [
    { name: 'LITRE',      label: 'Litre',        abbr: 'L',   desc: 'Metric volume' },
    { name: 'MILLILITRE', label: 'Millilitre',   abbr: 'mL',  desc: '1000mL = 1L' },
    { name: 'GALLON',     label: 'Gallon',       abbr: 'gal', desc: 'US gallon' },
  ],
  TEMPERATURE: [
    { name: 'CELSIUS',    label: 'Celsius',      abbr: '°C',  desc: 'Water freezes at 0°C' },
    { name: 'FAHRENHEIT', label: 'Fahrenheit',   abbr: '°F',  desc: 'Water freezes at 32°F' },
    { name: 'KELVIN',     label: 'Kelvin',       abbr: 'K',   desc: 'Absolute scale' },
  ]
};

function populateUnitSelect(selectId, category, selectedName) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const units = UNITS[category] || [];
  sel.innerHTML = units.map(u =>
    `<option value="${u.name}" ${u.name === selectedName ? 'selected' : ''}>${u.label} (${u.abbr})</option>`
  ).join('');
}
