import { v4 as uuidv4 } from 'uuid';
import type { ConditionCode, InspectionItem, Room } from './types';

export const DEFAULT_CONDITION_CODES: ConditionCode[] = [
  { id: 'cc_acc', code: '??', label: 'Acceptable', color: '#16A34A' },
  { id: 'cc_cln', code: 'C', label: 'Deep Clean', color: '#2563EB' },
  { id: 'cc_tu', code: 'TU', label: 'Touch Up Paint', color: '#D97706' },
  { id: 'cc_fp', code: 'FP', label: 'Full Paint', color: '#EA580C' },
  { id: 'cc_r', code: 'R', label: 'Repair', color: '#DC2626' },
  { id: 'cc_rr', code: 'RR', label: 'Remove & Replace', color: '#7C3AED' },
];

const ALL = DEFAULT_CONDITION_CODES.map(c => c.id);
const NO_PAINT = ['cc_acc', 'cc_cln', 'cc_r', 'cc_rr'];
const CEILING_CODES = ['cc_acc', 'cc_tu', 'cc_fp', 'cc_r'];
const MECH_CODES = ['cc_acc', 'cc_r', 'cc_rr'];

function it(name: string, ccs: string[] = ALL, billable = true): InspectionItem {
  return {
    id: uuidv4(),
    name,
    conditionCodeIds: ccs,
    allowNote: true,
    allowPhoto: false,
    isBillable: billable,
  };
}

function standardItems(extras: InspectionItem[] = []): InspectionItem[] {
  return [
    it('Walls'),
    it('Baseboards & Trim'),
    it('Flooring'),
    it('Doors'),
    it('Windows'),
    it('Blinds/Shades'),
    it('Light Fixtures'),
    it('Outlets & Switches', NO_PAINT),
    it('Smoke/CO Detectors', MECH_CODES),
    it('HVAC Vents', NO_PAINT),
    it('Ceiling Condition', CEILING_CODES),
    ...extras,
    it('Room-Specific Items'),
  ];
}

function bathroomItems(): InspectionItem[] {
  return [
    it('Walls'),
    it('Baseboards & Trim'),
    it('Flooring'),
    it('Doors'),
    it('Windows'),
    it('Light Fixtures / Fan'),
    it('Outlets & Switches', NO_PAINT),
    it('HVAC Vents', NO_PAINT),
    it('Ceiling Condition', CEILING_CODES),
    it('Cabinets / Countertops'),
    it('Shower / Tub Condition'),
    it('Room-Specific Items'),
  ];
}

export const STANDARD_ROOM_NAMES = [
  'Living Room',
  'Dining Area',
  'Kitchen',
  'Master Bedroom',
  'Bedroom 2',
  'Bedroom 3',
  'Bedroom 4',
  'Master Bathroom',
  'Hall Bath 1',
  'Hall Bath 2',
  'Laundry Room',
  'Entryway/Hallways',
  'Garage',
];

export function makeStandardRoom(name: string): Room {
  const lc = name.toLowerCase();
  let items: InspectionItem[];

  if (lc.includes('master bedroom') || lc.startsWith('bedroom')) {
    items = standardItems([it('Closet Shelving/Rods'), it('Light Fixtures / Fan')]);
  } else if (lc.includes('master bathroom') || lc.includes('hall bath') || lc.includes('bathroom')) {
    items = bathroomItems();
  } else if (lc.includes('kitchen')) {
    items = standardItems([it('Cabinets'), it('Countertops')]);
  } else if (lc.includes('garage')) {
    items = [
      it('Walls'),
      it('Flooring'),
      it('Doors'),
      it('Light Fixtures'),
      it('Outlets & Switches', NO_PAINT),
      it('Ceiling Condition', CEILING_CODES),
      it('Garage Door Opener', MECH_CODES),
      it('HVAC System Check', MECH_CODES),
      it('Breaker Box Check', MECH_CODES),
      it('Exterior Porch Condition'),
      it('Notes', ['cc_acc']),
    ];
  } else {
    items = standardItems();
  }

  return { id: uuidv4(), name, items };
}

export function makeDefaultTemplate() {
  const rooms: Room[] = [
    'Living Room',
    'Dining Area',
    'Kitchen',
    'Master Bedroom',
    'Master Bathroom',
    'Bedroom 2',
    'Bedroom 3',
    'Hall Bath 1',
    'Laundry Room',
    'Entryway/Hallways',
    'Garage',
  ].map(makeStandardRoom);

  return {
    name: 'Turns & Reno Inspection',
    version: 'V2026.1',
    conditionCodes: DEFAULT_CONDITION_CODES,
    rooms,
  };
}
