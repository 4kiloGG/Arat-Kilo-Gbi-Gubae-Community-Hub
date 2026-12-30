/**
 * Shared Ethiopian calendar (ባህረ ሐሳብ) date helper.
 * Centralizes the calendar constants, Bahre Hasab holiday calculator,
 * and Gregorian-to-Ethiopian date conversion used across the app.
 */

export const ETHIOPIAN_DAYS = ['ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ', 'እሁድ'];

export const ETHIOPIAN_TEWSAK = {
  'እሁድ': 7,
  'ሰኞ': 6,
  'ማክሰኞ': 5,
  'ረቡዕ': 4,
  'ሐሙስ': 3,
  'ዓርብ': 2,
  'ቅዳሜ': 8,
};

export const ETHIOPIAN_MONTHS = [
  'መስከረም',
  'ጥቅምት',
  'ኅዳር',
  'ታኅሣሥ',
  'ጥር',
  'የካቲት',
  'መጋቢት',
  'ሚያዝያ',
  'ግንቦት',
  'ሰኔ',
  'ሐምሌ',
  'ነሐሴ',
  'ጳጉሜ',
];

export const EVANGELISTS = ['ዮሐንስ', 'ማቴዎስ', 'ማርቆስ', 'ሉቃስ'];

const JD_EPOCH_OFFSET_AMETE_MIHRET = 1723856;

function gregorianToJdn(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/**
 * Convert a JavaScript Date (or ISO date string) to an Ethiopian calendar date.
 * Uses local calendar year/month/day to avoid UTC day-shift surprises.
 */
export function toEthiopianDate(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid date supplied to toEthiopianDate');
  }

  const jdn = gregorianToJdn(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const offset = jdn - JD_EPOCH_OFFSET_AMETE_MIHRET;
  const r = ((offset % 1461) + 1461) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);

  const year = 4 * Math.floor(offset / 1461) + Math.floor(r / 365) - Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;
  const monthName = ETHIOPIAN_MONTHS[month - 1];
  const weekday = ETHIOPIAN_DAYS[((jdn % 7) + 7) % 7];

  return {
    year,
    month,
    monthName,
    day,
    weekday,
    formatted: `${monthName} ${day}፣ ${year} ዓ.ም`,
  };
}

/**
 * Return the Ethiopian calendar year (ዓ.ም) for a given Date.
 */
export function getEthiopianYear(date = new Date()) {
  return toEthiopianDate(date).year;
}

/**
 * Format an Ethiopian date object or JS Date as e.g. "ታኅሣሥ 21፣ 2019 ዓ.ም".
 */
export function formatEthiopianDate(date = new Date()) {
  return toEthiopianDate(date).formatted;
}

/**
 * Calculate the Ethiopian Orthodox evangelist, fixed holidays, and movable
 * holidays/fasts for a given Ethiopian year (ዓ.ም).
 */
export function calculateBahreHasab(year) {
  const parsedYear = Number.parseInt(year, 10);
  if (Number.isNaN(parsedYear)) {
    throw new RangeError('Invalid Ethiopian year supplied to calculateBahreHasab');
  }

  const ameteAlem = parsedYear + 5500;
  const evangelist = EVANGELISTS[ameteAlem % 4];
  const meskerem1DayIdx = (ameteAlem + Math.floor(ameteAlem / 4)) % 7;
  const wember = (ameteAlem - 1) % 19;
  let metqe = (wember * 19) % 30;
  if (metqe === 0) metqe = 30;

  let bealeMetqeMonth;
  let bealeMetqeDay;
  if (metqe > 14) {
    bealeMetqeMonth = 'መስከረም';
    bealeMetqeDay = metqe;
  } else {
    bealeMetqeMonth = 'ጥቅምት';
    bealeMetqeDay = metqe;
  }

  const daysFromMeskerem1 =
    bealeMetqeMonth === 'መስከረም' ? bealeMetqeDay - 1 : 30 + bealeMetqeDay - 1;
  const bealeMetqeDayIdx = (meskerem1DayIdx + daysFromMeskerem1) % 7;
  const bealeMetqeDayName = ETHIOPIAN_DAYS[bealeMetqeDayIdx];
  const tewsakValue = ETHIOPIAN_TEWSAK[bealeMetqeDayName];
  const mebajaHamer = metqe + tewsakValue;

  let neneweMonth;
  let neneweDay;
  if (bealeMetqeMonth === 'መስከረም') {
    if (mebajaHamer > 30) {
      neneweMonth = 'የካቲት';
      neneweDay = mebajaHamer - 30;
    } else {
      neneweMonth = 'ጥር';
      neneweDay = mebajaHamer;
    }
  } else {
    neneweMonth = 'የካቲት';
    neneweDay = mebajaHamer;
  }

  const movableHolidays = [
    { name: 'ጾመ ነነዌ', month: neneweMonth, day: neneweDay, offset: 0 },
    { name: 'ዓቢይ ጾም', offset: 14 },
    { name: 'ደብረ ዘይት', offset: 41 },
    { name: 'ሆሣዕና', offset: 62 },
    { name: 'ስቅለት', offset: 67 },
    { name: 'ትንሣኤ', offset: 69 },
    { name: 'ርክበ ካህናት', offset: 93 },
    { name: 'ዕርገት', offset: 108 },
    { name: 'ጰራቅሊጦስ', offset: 118 },
    { name: 'ጾመ ሐዋርያት', offset: 119 },
    { name: 'ጾመ ድኅነት', offset: 121 },
  ].map((h) => {
    let mIdx;
    let d;
    if (h.name === 'ጾመ ነነዌ') {
      mIdx = ETHIOPIAN_MONTHS.indexOf(h.month);
      d = h.day;
    } else {
      const baseDays = (neneweMonth === 'ጥር' ? 4 * 30 : 5 * 30) + neneweDay;
      const totalDays = baseDays + h.offset;
      mIdx = Math.floor((totalDays - 1) / 30);
      d = ((totalDays - 1) % 30) + 1;
    }
    const totalDaysForWeekday = mIdx * 30 + d - 1;
    const dayIdx = (meskerem1DayIdx + totalDaysForWeekday) % 7;
    const dayName = ETHIOPIAN_DAYS[dayIdx];
    return { name: h.name, date: `${ETHIOPIAN_MONTHS[mIdx]} ${d} (${dayName})`, type: 'movable' };
  });

  const isYohannes = parsedYear % 4 === 0;
  const ledetDay = isYohannes ? 28 : 29;

  const fixedHolidays = [
    { name: 'እንቁጣጣሽ (አዲስ ዓመት)', date: 'መስከረም 1' },
    { name: 'መስቀል', date: 'መስከረም 17' },
    { name: 'ልደት (ገና)', date: `ታኅሣሥ ${ledetDay}` },
    { name: 'ጥምቀት', date: 'ጥር 11' },
    { name: 'ቃና ዘገሊላ', date: 'ጥር 12' },
    { name: 'ልደተ ማርያም (Nativity of Mary)', date: 'ግንቦት 1' },
    { name: 'ጾመ ጽጌ (Fast of Tsige)', date: 'መስከረም 26' },
    { name: 'ቁስቋም (Kuskwam)', date: 'ኅዳር 6' },
    { name: 'ጾመ ነቢያት (Fast of Prophets)', date: 'ኅዳር 15' },
    { name: 'ደብረ ታቦር (ቡሄ)', date: 'ነሐሴ 13' },
    { name: 'ጾመ ፍልሰታ (የፍልሰታ መግቢያ)', date: 'ነሐሴ 1' },
    { name: 'ፍልሰታ ለማርያም', date: 'ነሐሴ 16' },
  ].map((h) => {
    const [mName, d] = h.date.split(' ');
    const mIdx = ETHIOPIAN_MONTHS.indexOf(mName);
    const totalDaysForWeekday = mIdx * 30 + Number.parseInt(d, 10) - 1;
    const dayIdx = (meskerem1DayIdx + totalDaysForWeekday) % 7;
    const dayName = ETHIOPIAN_DAYS[dayIdx];
    return { ...h, date: `${h.date} (${dayName})`, type: 'fixed' };
  });

  return { evangelist, holidays: [...fixedHolidays, ...movableHolidays] };
}
