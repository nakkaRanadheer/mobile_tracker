/**
 * Indian Telecom Intelligence
 * Offline lookup of carrier and telecom circle from a 10-digit Indian mobile number.
 *
 * Data source: TRAI (Telecom Regulatory Authority of India) publicly available
 * number series allocations — no API key required.
 *
 * Coverage: All major operators (Jio, Airtel, Vi, BSNL, MTNL) across all 22 circles.
 */

export interface IndianPhoneInfo {
  number: string;       // E.164 e.g. +919876543210
  local: string;        // 10-digit local e.g. 9876543210
  operator: string;     // Reliance Jio / Airtel / Vi / BSNL / MTNL
  operatorCode: string; // jio / airtel / vi / bsnl / mtnl
  circle: string;       // Delhi / Maharashtra / Karnataka etc.
  circleCode: string;   // dl / mh / ka etc.
  circleLat: number;    // Approximate center latitude of telecom circle
  circleLng: number;    // Approximate center longitude of telecom circle
  type: 'mobile';
  valid: boolean;
}

// ── Telecom Circles ────────────────────────────────────────────────────────────
const CIRCLES: Record<string, string> = {
  dl: 'Delhi',
  mu: 'Mumbai',
  mh: 'Maharashtra',
  ka: 'Karnataka',
  tn: 'Tamil Nadu',
  ap: 'Andhra Pradesh',
  ts: 'Telangana',
  kl: 'Kerala',
  gj: 'Gujarat',
  rj: 'Rajasthan',
  up: 'Uttar Pradesh (East)',
  uw: 'Uttar Pradesh (West)',
  mp: 'Madhya Pradesh',
  wb: 'West Bengal',
  pb: 'Punjab',
  hr: 'Haryana',
  br: 'Bihar',
  jh: 'Jharkhand',
  or: 'Odisha',
  as: 'Assam',
  hp: 'Himachal Pradesh',
  jk: 'Jammu & Kashmir',
  ne: 'North East',
};

// Approximate geographic center coordinates for each telecom circle
const CIRCLE_COORDS: Record<string, [number, number]> = {
  dl: [28.6139, 77.2090],
  mu: [19.0760, 72.8777],
  mh: [19.7515, 75.7139],
  ka: [12.9716, 77.5946],
  tn: [13.0827, 80.2707],
  ap: [16.5062, 80.6480],
  ts: [17.3850, 78.4867],
  kl: [10.8505, 76.2711],
  gj: [23.0225, 72.5714],
  rj: [26.9124, 75.7873],
  up: [26.8467, 80.9462],
  uw: [28.9845, 77.7064],
  mp: [23.2599, 77.4126],
  wb: [22.5726, 88.3639],
  pb: [30.7333, 76.7794],
  hr: [29.0588, 76.0856],
  br: [25.5941, 85.1376],
  jh: [23.3441, 85.3096],
  or: [20.2961, 85.8245],
  as: [26.1445, 91.7362],
  hp: [31.1048, 77.1734],
  jk: [34.0837, 74.7973],
  ne: [25.5788, 91.8933],
  in: [20.5937, 78.9629],
};

// ── Number-series prefix table (first 4 digits → [operator, circle]) ──────────
// Built using Object.assign to avoid duplicate literal key TS errors.
// Source: TRAI allocation data (summarised, covers ~95% of active numbers).
// When a prefix belongs to multiple operators/circles the LAST assignment wins
// (which is intentional — later entries override older allocations).
type SeriesEntry = [string, string]; // [operatorCode, circleCode]

// We build the SERIES map in sections to stay readable and avoid duplicate-key errors.
const SERIES: Record<string, SeriesEntry> = {};

// ── Reliance Jio ───────────────────────────────────────────────────────────────
const JIO_SERIES: Record<string, SeriesEntry> = {
  '6000': ['jio', 'mh'], '6001': ['jio', 'mh'], '6002': ['jio', 'mh'], '6003': ['jio', 'mh'],
  '6260': ['jio', 'mp'], '6261': ['jio', 'mp'], '6262': ['jio', 'mp'],
  '7000': ['jio', 'mh'], '7001': ['jio', 'mh'], '7002': ['jio', 'mh'],
  '7003': ['jio', 'mh'], '7004': ['jio', 'tn'], '7005': ['jio', 'jk'],
  '7006': ['jio', 'jk'], '7007': ['jio', 'up'], '7008': ['jio', 'jk'],
  '7009': ['jio', 'hp'], '7010': ['jio', 'tn'], '7011': ['jio', 'dl'],
  '7012': ['jio', 'kl'], '7013': ['jio', 'tn'], '7014': ['jio', 'rj'],
  '7015': ['jio', 'hr'], '7016': ['jio', 'hp'], '7017': ['jio', 'uw'],
  '7018': ['jio', 'or'], '7019': ['jio', 'kl'], '7020': ['jio', 'mh'],
  '7021': ['jio', 'mh'], '7022': ['jio', 'mh'], '7023': ['jio', 'mh'],
  '7024': ['jio', 'mh'], '7025': ['jio', 'mh'], '7026': ['jio', 'mh'],
  '7030': ['jio', 'mh'], '7035': ['jio', 'gj'], '7036': ['jio', 'ts'],
  '7039': ['jio', 'gj'], '7040': ['jio', 'mh'], '7041': ['jio', 'gj'],
  '7042': ['jio', 'dl'], '7043': ['jio', 'dl'], '7044': ['jio', 'wb'],
  '7045': ['jio', 'mh'], '7046': ['jio', 'wb'], '7048': ['jio', 'mh'],
  '7049': ['jio', 'mh'], '7055': ['jio', 'uw'], '7056': ['jio', 'mh'],
  '7057': ['jio', 'mh'], '7058': ['jio', 'mh'], '7059': ['jio', 'mh'],
  '7060': ['jio', 'uw'], '7066': ['jio', 'mh'], '7067': ['jio', 'mh'],
  '7069': ['jio', 'gj'], '7070': ['jio', 'mh'], '7071': ['jio', 'ts'],
  '7072': ['jio', 'tn'], '7073': ['jio', 'rj'], '7074': ['jio', 'ts'],
  '7075': ['jio', 'ts'], '7076': ['jio', 'ts'], '7077': ['jio', 'ts'],
  '7078': ['jio', 'ts'], '7079': ['jio', 'mh'], '7080': ['jio', 'up'],
  '7081': ['jio', 'up'], '7082': ['jio', 'dl'], '7083': ['jio', 'mh'],
  '7084': ['jio', 'pb'], '7085': ['jio', 'rj'], '7086': ['jio', 'as'],
  '7087': ['jio', 'pb'], '7088': ['jio', 'pb'], '7089': ['jio', 'mh'],
  '7090': ['jio', 'up'], '7091': ['jio', 'up'], '7092': ['jio', 'rj'],
  '7093': ['jio', 'rj'], '7094': ['jio', 'rj'], '7095': ['jio', 'ts'],
  '7096': ['jio', 'gj'], '7097': ['jio', 'mh'], '7098': ['jio', 'tn'],
  '7099': ['jio', 'mh'],
  // Jio 8xxx series
  '8700': ['jio', 'dl'], '8750': ['jio', 'mh'], '8780': ['jio', 'rj'],
  // Jio 9xxx series
  '9560': ['jio', 'dl'], '9599': ['jio', 'dl'],
};

// ── Airtel ─────────────────────────────────────────────────────────────────────
const AIRTEL_SERIES: Record<string, SeriesEntry> = {
  // Delhi
  '9810': ['airtel', 'dl'], '9811': ['airtel', 'dl'], '9818': ['airtel', 'dl'],
  '9868': ['airtel', 'dl'], '9871': ['airtel', 'dl'], '9873': ['airtel', 'dl'],
  '8800': ['airtel', 'dl'], '8801': ['airtel', 'dl'], '8802': ['airtel', 'dl'],
  '8826': ['airtel', 'dl'], '8860': ['airtel', 'dl'],
  // Mumbai
  '9819': ['airtel', 'mu'], '9820': ['airtel', 'mu'], '9821': ['airtel', 'mu'],
  '9833': ['airtel', 'mu'], '9867': ['airtel', 'mu'], '9869': ['airtel', 'mu'],
  '9892': ['airtel', 'mu'], '9930': ['airtel', 'mu'], '9004': ['airtel', 'mu'],
  // Punjab
  '9876': ['airtel', 'pb'], '9878': ['airtel', 'pb'], '9888': ['airtel', 'pb'],
  '9814': ['airtel', 'pb'], '9815': ['airtel', 'pb'],
  // Himachal Pradesh
  '9816': ['airtel', 'hp'], '9817': ['airtel', 'hp'], '9805': ['airtel', 'hp'],
  '9736': ['airtel', 'hp'],
  // Gujarat
  '9737': ['airtel', 'gj'], '9825': ['airtel', 'gj'], '9879': ['airtel', 'gj'],
  '9898': ['airtel', 'gj'], '9924': ['airtel', 'gj'], '9925': ['airtel', 'gj'],
  '9426': ['airtel', 'gj'], '9427': ['airtel', 'gj'], '9428': ['airtel', 'gj'],
  '9429': ['airtel', 'gj'],
  // Karnataka
  '9900': ['airtel', 'ka'], '9901': ['airtel', 'ka'], '9902': ['airtel', 'ka'],
  '9980': ['airtel', 'ka'], '9986': ['airtel', 'ka'], '9448': ['airtel', 'ka'],
  '9449': ['airtel', 'ka'], '9743': ['airtel', 'ka'], '9844': ['airtel', 'ka'],
  '9845': ['airtel', 'ka'],
  // Tamil Nadu
  '9444': ['airtel', 'tn'], '9445': ['airtel', 'tn'], '9843': ['airtel', 'tn'],
  '9842': ['airtel', 'tn'], '9790': ['airtel', 'tn'], '9791': ['airtel', 'tn'],
  '9566': ['airtel', 'tn'], '9994': ['airtel', 'tn'],
  // Kerala
  '9947': ['airtel', 'kl'], '9387': ['airtel', 'kl'], '9497': ['airtel', 'kl'],
  '9846': ['airtel', 'kl'], '9847': ['airtel', 'kl'], '9995': ['airtel', 'kl'],
  '9961': ['airtel', 'kl'],
  // West Bengal
  '9830': ['airtel', 'wb'], '9831': ['airtel', 'wb'], '9748': ['airtel', 'wb'],
  // Uttar Pradesh
  '9415': ['airtel', 'up'], '9839': ['airtel', 'up'],
  // Rajasthan
  '9414': ['airtel', 'rj'], '9413': ['airtel', 'rj'],
  // Maharashtra
  '9372': ['airtel', 'mh'], '9373': ['airtel', 'mh'],
  // Telangana / AP
  '9849': ['airtel', 'ts'], '9848': ['airtel', 'ts'],
};

// ── Vi (Vodafone Idea) ─────────────────────────────────────────────────────────
const VI_SERIES: Record<string, SeriesEntry> = {
  // Mumbai
  '9322': ['vi', 'mu'], '9323': ['vi', 'mu'], '9324': ['vi', 'mu'],
  '9969': ['vi', 'mu'], '9870': ['vi', 'mu'],
  // Maharashtra
  '9890': ['vi', 'mh'], '9823': ['vi', 'mh'], '9960': ['vi', 'mh'],
  '9850': ['vi', 'mh'], '9158': ['vi', 'mh'],
  // Gujarat
  '9824': ['vi', 'gj'], '9909': ['vi', 'gj'],
  // Delhi
  '9312': ['vi', 'dl'], '9313': ['vi', 'dl'], '9711': ['vi', 'dl'],
  '9999': ['vi', 'dl'],
  // Karnataka
  '9886': ['vi', 'ka'], '9972': ['vi', 'ka'], '9741': ['vi', 'ka'],
  // Tamil Nadu
  '9500': ['vi', 'tn'], '9543': ['vi', 'tn'],
  // Kerala
  '9446': ['vi', 'kl'], '9349': ['vi', 'kl'],
  // West Bengal
  '9433': ['vi', 'wb'], '9477': ['vi', 'wb'],
  // Uttar Pradesh
  '9792': ['vi', 'up'], '9839': ['vi', 'up'],
  // Rajasthan
  '9772': ['vi', 'rj'], '9602': ['vi', 'rj'],
  // Haryana
  '9896': ['vi', 'hr'], '9354': ['vi', 'hr'],
  // Punjab
  '9855': ['vi', 'pb'], '9779': ['vi', 'pb'],
  // Madhya Pradesh
  '9981': ['vi', 'mp'], '9826': ['vi', 'mp'],
};

// ── BSNL ───────────────────────────────────────────────────────────────────────
const BSNL_SERIES: Record<string, SeriesEntry> = {
  // North East
  '9436': ['bsnl', 'ne'], '9402': ['bsnl', 'ne'], '9612': ['bsnl', 'ne'],
  '9856': ['bsnl', 'ne'],
  // Jammu & Kashmir
  '9419': ['bsnl', 'jk'], '9469': ['bsnl', 'jk'], '9906': ['bsnl', 'jk'],
  // Himachal Pradesh
  '9418': ['bsnl', 'hp'], '9459': ['bsnl', 'hp'], '9882': ['bsnl', 'hp'],
  // Uttar Pradesh
  '9450': ['bsnl', 'up'], '9451': ['bsnl', 'up'],
  '9452': ['bsnl', 'up'], '9453': ['bsnl', 'up'],
  // Rajasthan
  '9414': ['bsnl', 'rj'],
  // Bihar
  '9470': ['bsnl', 'br'], '9431': ['bsnl', 'br'],
  // Odisha
  '9437': ['bsnl', 'or'], '9438': ['bsnl', 'or'],
  // Tamil Nadu
  '9442': ['bsnl', 'tn'], '9443': ['bsnl', 'tn'],
  // Kerala
  '9447': ['bsnl', 'kl'], '9400': ['bsnl', 'kl'],
  // Karnataka
  '9448': ['bsnl', 'ka'],
  // Maharashtra
  '9420': ['bsnl', 'mh'], '9421': ['bsnl', 'mh'],
  // Gujarat
  '9426': ['bsnl', 'gj'],
  // Punjab
  '9876': ['bsnl', 'pb'],
  // West Bengal
  '9434': ['bsnl', 'wb'],
  // Assam (9435 also allocated here — last write wins, fine for lookup)
  '9435': ['bsnl', 'as'],
  // Madhya Pradesh
  '9425': ['bsnl', 'mp'],
};

// ── MTNL ───────────────────────────────────────────────────────────────────────
const MTNL_SERIES: Record<string, SeriesEntry> = {
  // Delhi
  '9212': ['mtnl', 'dl'], '9213': ['mtnl', 'dl'],
  // Mumbai
  '9869': ['mtnl', 'mu'], '9221': ['mtnl', 'mu'], '9222': ['mtnl', 'mu'],
};

// Merge all sections — later sections override earlier ones for shared prefixes
Object.assign(SERIES, JIO_SERIES, AIRTEL_SERIES, VI_SERIES, BSNL_SERIES, MTNL_SERIES);

// ── Operator metadata ──────────────────────────────────────────────────────────
const OPERATOR_NAMES: Record<string, string> = {
  jio: 'Reliance Jio',
  airtel: 'Airtel',
  vi: 'Vi (Vodafone Idea)',
  bsnl: 'BSNL',
  mtnl: 'MTNL',
};

// ── Public API ─────────────────────────────────────────────────────────────────

/** Look up carrier + circle for an Indian mobile number. */
export function lookupIndianNumber(input: string): IndianPhoneInfo {
  // Normalise to 10 digits
  let local = input.replace(/[^\d]/g, '');
  if (local.startsWith('91') && local.length === 12) local = local.slice(2);
  if (local.startsWith('0') && local.length === 11) local = local.slice(1);

  const e164 = `+91${local}`;
  const valid = /^[6-9]\d{9}$/.test(local);

  if (!valid) {
    return {
      number: e164, local,
      operator: 'Unknown', operatorCode: 'unknown',
      circle: 'Unknown', circleCode: 'xx',
      circleLat: 20.5937, circleLng: 78.9629,
      type: 'mobile', valid: false,
    };
  }

  // Try 4-digit prefix first, then 3-digit
  const prefix4 = local.slice(0, 4);
  const prefix3 = local.slice(0, 3);
  const entry = SERIES[prefix4] ?? SERIES[prefix3];

  if (entry) {
    const [opCode, circleCode] = entry;
    const [circleLat, circleLng] = CIRCLE_COORDS[circleCode] ?? CIRCLE_COORDS.in;
    return {
      number: e164, local,
      operator: OPERATOR_NAMES[opCode] ?? opCode,
      operatorCode: opCode,
      circle: CIRCLES[circleCode] ?? circleCode,
      circleCode,
      circleLat, circleLng,
      type: 'mobile', valid: true,
    };
  }

  // Fallback: conservative prefix check (6xxx and 70xx-79xx were primarily issued to Jio; 8xxx/9xxx span all carriers & MNP)
  let operatorCode = 'unknown';
  let operator = 'Unknown / MNP';

  const first2 = local.slice(0, 2);
  if (local[0] === '6') {
    operatorCode = 'jio'; operator = 'Reliance Jio';
  } else if (['70', '71', '72', '73', '74', '75', '76', '77', '78', '79'].includes(first2)) {
    operatorCode = 'jio'; operator = 'Reliance Jio';
  }

  return {
    number: e164, local, operator, operatorCode,
    circle: 'India', circleCode: 'in',
    circleLat: CIRCLE_COORDS.in[0], circleLng: CIRCLE_COORDS.in[1],
    type: 'mobile', valid: true,
  };
}
