export interface CalendarDayCell {
  dateKey: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`;
}

export function getTodayDateString(now: Date = new Date()): string {
  return formatLocalDate(now);
}

export function getCurrentMonthKey(now: Date = new Date()): string {
  return `${now.getFullYear()}-${padTwo(now.getMonth() + 1)}`;
}

export function isValidDateString(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d
  );
}

export function parseMonthKey(monthKey: string): { year: number; month: number } {
  const [y, m] = monthKey.split('-').map(Number);
  return { year: y, month: m };
}

export function getMonthKeyFromDate(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const { year, month } = parseMonthKey(monthKey);
  const shifted = new Date(year, month - 1 + deltaMonths, 1);
  return `${shifted.getFullYear()}-${padTwo(shifted.getMonth() + 1)}`;
}

export function getPreviousMonthKey(monthKey: string): string {
  return shiftMonthKey(monthKey, -1);
}

export function getDaysInMonth(monthKey: string): number {
  const { year, month } = parseMonthKey(monthKey);
  return new Date(year, month, 0).getDate();
}

export function getElapsedDaysInMonthForAverage(
  monthKey: string,
  todayStr: string = getTodayDateString()
): number {
  const currentMonthKey = getMonthKeyFromDate(todayStr);
  if (monthKey === currentMonthKey) {
    const day = Number(todayStr.slice(8, 10));
    return Math.max(1, day);
  }
  return getDaysInMonth(monthKey);
}

export function formatMonthLabel(monthKey: string): string {
  const { year, month } = parseMonthKey(monthKey);
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

export function formatShortMonthLabel(monthKey: string): string {
  const { year, month } = parseMonthKey(monthKey);
  return `${SHORT_MONTH_NAMES[month - 1]} ${year}`;
}

export function getShortMonthName(monthIndexZeroBased: number): string {
  return SHORT_MONTH_NAMES[monthIndexZeroBased] ?? '';
}

export function formatDateHeader(
  dateStr: string,
  todayStr: string = getTodayDateString()
): string {
  if (dateStr === todayStr) {
    return 'Today';
  }

  const [ty, tm, td] = todayStr.split('-').map(Number);
  const yesterday = formatLocalDate(new Date(ty, tm - 1, td - 1));
  if (dateStr === yesterday) {
    return 'Yesterday';
  }

  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${SHORT_WEEKDAYS[dt.getDay()]}, ${d} ${SHORT_MONTH_NAMES[m - 1]} ${y}`;
}

export function formatCompactDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${d} ${SHORT_MONTH_NAMES[m - 1]} ${y}`;
}

export function buildCalendarGrid(
  monthKey: string,
  todayStr: string = getTodayDateString()
): CalendarDayCell[] {
  const { year, month } = parseMonthKey(monthKey);
  const firstDayOfMonth = new Date(year, month - 1, 1);
  const startWeekday = firstDayOfMonth.getDay(); // 0 = Sunday
  const daysInMonth = getDaysInMonth(monthKey);
  const totalSlots = startWeekday + daysInMonth > 35 ? 42 : 35;

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < totalSlots; i++) {
    const cellDate = new Date(year, month - 1, 1 - startWeekday + i);
    const dateKey = formatLocalDate(cellDate);
    cells.push({
      dateKey,
      dayNumber: cellDate.getDate(),
      isCurrentMonth:
        cellDate.getFullYear() === year && cellDate.getMonth() === month - 1,
      isToday: dateKey === todayStr,
    });
  }
  return cells;
}

export function getWeekdayLabels(): readonly string[] {
  return SHORT_WEEKDAYS;
}
