import type { LunarDate } from './lunar';

export interface Holiday {
  key: string;
  name: { vi: string; en: string };
  /** Short label that fits a month cell on a phone. */
  short: { vi: string; en: string };
  icon: string;
  /** Official public holiday (ngày nghỉ lễ chính thức). */
  official?: boolean;
}

interface SolarHolidayRule extends Holiday {
  type: 'solar';
  month: number;
  day: number;
}

interface LunarHolidayRule extends Holiday {
  type: 'lunar';
  month: number;
  day: number;
}

/**
 * Vietnamese traditional and national holidays. Display-only for now (M1);
 * becomes a read-only "holiday calendar" with per-item toggles later.
 */
export const HOLIDAY_RULES: (SolarHolidayRule | LunarHolidayRule)[] = [
  { type: 'solar', month: 1, day: 1, key: 'new-year', icon: '🎉', short: { vi: 'Tết Tây', en: 'New Yr' }, official: true, name: { vi: 'Tết Dương lịch', en: "New Year's Day" } },
  { type: 'solar', month: 2, day: 3, key: 'cpv', icon: '🚩', short: { vi: '3/2', en: '3/2' }, name: { vi: 'Ngày thành lập Đảng', en: 'Communist Party Founding Day' } },
  { type: 'solar', month: 2, day: 14, key: 'valentine', icon: '💝', short: { vi: 'Tình yêu', en: 'Love' }, name: { vi: 'Lễ Tình nhân', en: "Valentine's Day" } },
  { type: 'solar', month: 3, day: 8, key: 'women-intl', icon: '🌷', short: { vi: '8/3', en: '8 Mar' }, name: { vi: 'Quốc tế Phụ nữ', en: "International Women's Day" } },
  { type: 'solar', month: 4, day: 30, key: 'reunification', icon: '🇻🇳', short: { vi: '30/4', en: '30/4' }, official: true, name: { vi: 'Giải phóng miền Nam', en: 'Reunification Day' } },
  { type: 'solar', month: 5, day: 1, key: 'labour', icon: '🛠️', short: { vi: '1/5', en: 'Labour' }, official: true, name: { vi: 'Quốc tế Lao động', en: 'Labour Day' } },
  { type: 'solar', month: 6, day: 1, key: 'children', icon: '🎈', short: { vi: 'Thiếu nhi', en: 'Kids' }, name: { vi: 'Quốc tế Thiếu nhi', en: "Children's Day" } },
  { type: 'solar', month: 9, day: 2, key: 'national', icon: '🇻🇳', short: { vi: '2/9', en: '2/9' }, official: true, name: { vi: 'Quốc khánh', en: 'National Day' } },
  { type: 'solar', month: 10, day: 20, key: 'women-vn', icon: '🌷', short: { vi: '20/10', en: '20/10' }, name: { vi: 'Ngày Phụ nữ Việt Nam', en: "Vietnamese Women's Day" } },
  { type: 'solar', month: 11, day: 20, key: 'teachers', icon: '📚', short: { vi: 'Nhà giáo', en: 'Teacher' }, name: { vi: 'Ngày Nhà giáo Việt Nam', en: "Teachers' Day" } },
  { type: 'solar', month: 12, day: 24, key: 'christmas-eve', icon: '🎄', short: { vi: 'Đêm Noel', en: 'Xmas Eve' }, name: { vi: 'Đêm Giáng sinh', en: 'Christmas Eve' } },
  { type: 'solar', month: 12, day: 25, key: 'christmas', icon: '🎄', short: { vi: 'Noel', en: 'Xmas' }, name: { vi: 'Giáng sinh', en: 'Christmas' } },

  { type: 'solar', month: 2, day: 27, key: 'doctors', icon: '⚕️', short: { vi: 'Thầy thuốc', en: 'Doctors' }, name: { vi: 'Ngày Thầy thuốc Việt Nam', en: 'Vietnamese Doctors\' Day' } },
  { type: 'solar', month: 5, day: 19, key: 'ho-birthday', icon: '🌻', short: { vi: '19/5', en: '19/5' }, name: { vi: 'Sinh nhật Bác Hồ', en: 'Ho Chi Minh\'s Birthday' } },
  { type: 'solar', month: 6, day: 28, key: 'family', icon: '🏠', short: { vi: 'Gia đình', en: 'Family' }, name: { vi: 'Ngày Gia đình Việt Nam', en: 'Vietnamese Family Day' } },
  { type: 'solar', month: 7, day: 27, key: 'invalids', icon: '🕯️', short: { vi: '27/7', en: '27/7' }, name: { vi: 'Ngày Thương binh – Liệt sĩ', en: 'War Invalids and Martyrs Day' } },
  { type: 'solar', month: 10, day: 13, key: 'entrepreneurs', icon: '💼', short: { vi: 'Doanh nhân', en: 'Business' }, name: { vi: 'Ngày Doanh nhân Việt Nam', en: 'Vietnamese Entrepreneurs Day' } },
  { type: 'solar', month: 10, day: 31, key: 'halloween', icon: '🎃', short: { vi: 'Halloween', en: 'Hallow.' }, name: { vi: 'Halloween', en: 'Halloween' } },
  { type: 'solar', month: 12, day: 22, key: 'army', icon: '🎖️', short: { vi: '22/12', en: '22/12' }, name: { vi: 'Ngày thành lập Quân đội Nhân dân', en: 'People\'s Army Day' } },

  { type: 'lunar', month: 1, day: 1, key: 'tet-1', icon: '🧧', short: { vi: 'Tết', en: 'Tết' }, official: true, name: { vi: 'Tết Nguyên Đán', en: 'Lunar New Year' } },
  { type: 'lunar', month: 1, day: 2, key: 'tet-2', icon: '🧧', short: { vi: 'Mùng 2', en: 'Tết 2' }, official: true, name: { vi: 'Mùng 2 Tết', en: 'Lunar New Year (2nd day)' } },
  { type: 'lunar', month: 1, day: 3, key: 'tet-3', icon: '🧧', short: { vi: 'Mùng 3', en: 'Tết 3' }, official: true, name: { vi: 'Mùng 3 Tết', en: 'Lunar New Year (3rd day)' } },
  { type: 'lunar', month: 1, day: 15, key: 'nguyen-tieu', icon: '🏮', short: { vi: 'Rằm G.', en: 'Lantern' }, name: { vi: 'Rằm tháng Giêng', en: 'Lantern Festival' } },
  { type: 'lunar', month: 3, day: 3, key: 'han-thuc', icon: '🍡', short: { vi: 'Hàn thực', en: 'Cold Fd' }, name: { vi: 'Tết Hàn thực', en: 'Cold Food Festival' } },
  { type: 'lunar', month: 3, day: 10, key: 'hung-kings', icon: '🙏', short: { vi: 'Giỗ Tổ', en: 'Hùng K.' }, official: true, name: { vi: 'Giỗ Tổ Hùng Vương', en: 'Hung Kings Commemoration' } },
  { type: 'lunar', month: 4, day: 15, key: 'vesak', icon: '🙏', short: { vi: 'Phật Đản', en: 'Vesak' }, name: { vi: 'Lễ Phật Đản', en: 'Vesak' } },
  { type: 'lunar', month: 5, day: 5, key: 'doan-ngo', icon: '🌿', short: { vi: 'Đoan Ngọ', en: 'Đoan Ng.' }, name: { vi: 'Tết Đoan Ngọ', en: 'Double Fifth Festival' } },
  { type: 'lunar', month: 7, day: 15, key: 'vu-lan', icon: '🌹', short: { vi: 'Vu Lan', en: 'Vu Lan' }, name: { vi: 'Lễ Vu Lan', en: 'Vu Lan Festival' } },
  { type: 'lunar', month: 8, day: 15, key: 'trung-thu', icon: '🥮', short: { vi: 'Trung Thu', en: 'Mid-Aut.' }, name: { vi: 'Tết Trung Thu', en: 'Mid-Autumn Festival' } },
  { type: 'lunar', month: 12, day: 23, key: 'ong-tao', icon: '🐟', short: { vi: 'Ông Táo', en: 'Táo Day' }, name: { vi: 'Ông Công Ông Táo', en: 'Kitchen Gods Day' } },
];

/**
 * Holidays on a given day. Lunar holidays only match regular (non-leap) months.
 * `isLastLunarDayOfYear` adds Giao thừa (New Year's Eve, last day of month 12).
 */
export function holidaysOn(
  solar: { day: number; month: number },
  lunar: LunarDate,
  isLastLunarDayOfYear: boolean,
): Holiday[] {
  const out: Holiday[] = [];
  for (const r of HOLIDAY_RULES) {
    if (r.type === 'solar' && r.month === solar.month && r.day === solar.day) out.push(r);
    else if (r.type === 'lunar' && !lunar.leap && r.month === lunar.month && r.day === lunar.day) out.push(r);
  }
  if (isLastLunarDayOfYear) {
    out.unshift({ key: 'giao-thua', icon: '🎆', short: { vi: 'Giao thừa', en: 'NY Eve' }, official: true, name: { vi: 'Giao thừa', en: "Lunar New Year's Eve" } });
  }
  return out;
}
