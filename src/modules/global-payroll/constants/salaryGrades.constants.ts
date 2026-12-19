export interface SalaryGradeBand {
  gradeCode: string;
  gradeName: string;
  level: number;
  minSalary: number;
  midSalary: number;
  maxSalary: number;
  currencyCode: string;
  description: string;
  typicalStructure: string;
}

export const DEFAULT_SALARY_GRADES: Record<string, SalaryGradeBand[]> = {
  IN: [
    {
      gradeCode: 'L1',
      gradeName: 'Entry / Junior Associate',
      level: 1,
      minSalary: 300000,
      midSalary: 450000,
      maxSalary: 600000,
      currencyCode: 'INR',
      description: 'Entry level individual contributor',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L2',
      gradeName: 'Associate / Specialist',
      level: 2,
      minSalary: 550000,
      midSalary: 800000,
      maxSalary: 1050000,
      currencyCode: 'INR',
      description: 'Experienced individual contributor',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L3',
      gradeName: 'Senior Specialist / Team Lead',
      level: 3,
      minSalary: 950000,
      midSalary: 1400000,
      maxSalary: 1850000,
      currencyCode: 'INR',
      description: 'Senior IC or operational lead',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L4',
      gradeName: 'Manager / Technical Architect',
      level: 4,
      minSalary: 1700000,
      midSalary: 2350000,
      maxSalary: 3000000,
      currencyCode: 'INR',
      description: 'People manager or technical specialist',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L5',
      gradeName: 'Senior Manager / Associate Director',
      level: 5,
      minSalary: 2800000,
      midSalary: 3900000,
      maxSalary: 5000000,
      currencyCode: 'INR',
      description: 'Department leader / functional head',
      typicalStructure: 'EXECUTIVE-VARIABLE',
    },
    {
      gradeCode: 'L6',
      gradeName: 'Director / Practice Head',
      level: 6,
      minSalary: 4500000,
      midSalary: 6250000,
      maxSalary: 8000000,
      currencyCode: 'INR',
      description: 'Strategic leadership',
      typicalStructure: 'EXECUTIVE-VARIABLE',
    },
    {
      gradeCode: 'L7',
      gradeName: 'VP / Executive Leadership',
      level: 7,
      minSalary: 7500000,
      midSalary: 10750000,
      maxSalary: 14000000,
      currencyCode: 'INR',
      description: 'Executive team',
      typicalStructure: 'EXECUTIVE-VARIABLE',
    },
  ],
  AE: [
    {
      gradeCode: 'L1',
      gradeName: 'Entry / Associate',
      level: 1,
      minSalary: 5000,
      midSalary: 7500,
      maxSalary: 10000,
      currencyCode: 'AED',
      description: 'Entry level associate (monthly)',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L2',
      gradeName: 'Senior Associate / Specialist',
      level: 2,
      minSalary: 9000,
      midSalary: 13500,
      maxSalary: 18000,
      currencyCode: 'AED',
      description: 'Experienced contributor',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L3',
      gradeName: 'Lead / Supervisor',
      level: 3,
      minSalary: 16000,
      midSalary: 23000,
      maxSalary: 30000,
      currencyCode: 'AED',
      description: 'Team lead or technical lead',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L4',
      gradeName: 'Manager',
      level: 4,
      minSalary: 26000,
      midSalary: 35500,
      maxSalary: 45000,
      currencyCode: 'AED',
      description: 'Department manager',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L5',
      gradeName: 'Senior Manager / Head of Dept',
      level: 5,
      minSalary: 40000,
      midSalary: 55000,
      maxSalary: 70000,
      currencyCode: 'AED',
      description: 'Function lead',
      typicalStructure: 'EXECUTIVE-VARIABLE',
    },
    {
      gradeCode: 'L6',
      gradeName: 'Director',
      level: 6,
      minSalary: 65000,
      midSalary: 85000,
      maxSalary: 105000,
      currencyCode: 'AED',
      description: 'Division director',
      typicalStructure: 'EXECUTIVE-VARIABLE',
    },
    {
      gradeCode: 'L7',
      gradeName: 'VP / C-Level',
      level: 7,
      minSalary: 95000,
      midSalary: 132500,
      maxSalary: 170000,
      currencyCode: 'AED',
      description: 'Executive leadership',
      typicalStructure: 'EXECUTIVE-VARIABLE',
    },
  ],
  US: [
    {
      gradeCode: 'L1',
      gradeName: 'Associate',
      level: 1,
      minSalary: 45000,
      midSalary: 60000,
      maxSalary: 75000,
      currencyCode: 'USD',
      description: 'Entry level (annual)',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L2',
      gradeName: 'Mid-Level Specialist',
      level: 2,
      minSalary: 70000,
      midSalary: 90000,
      maxSalary: 110000,
      currencyCode: 'USD',
      description: 'Experienced IC',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L3',
      gradeName: 'Senior Specialist',
      level: 3,
      minSalary: 100000,
      midSalary: 130000,
      maxSalary: 160000,
      currencyCode: 'USD',
      description: 'Senior IC or lead',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L4',
      gradeName: 'Manager',
      level: 4,
      minSalary: 145000,
      midSalary: 180000,
      maxSalary: 215000,
      currencyCode: 'USD',
      description: 'Engineering or operations manager',
      typicalStructure: 'CTC-STANDARD',
    },
    {
      gradeCode: 'L5',
      gradeName: 'Senior Manager / Director',
      level: 5,
      minSalary: 195000,
      midSalary: 240000,
      maxSalary: 285000,
      currencyCode: 'USD',
      description: 'Director level',
      typicalStructure: 'EXECUTIVE-VARIABLE',
    },
    {
      gradeCode: 'L6',
      gradeName: 'Senior Director',
      level: 6,
      minSalary: 260000,
      midSalary: 320000,
      maxSalary: 380000,
      currencyCode: 'USD',
      description: 'Senior leadership',
      typicalStructure: 'EXECUTIVE-VARIABLE',
    },
    {
      gradeCode: 'L7',
      gradeName: 'VP / Executive',
      level: 7,
      minSalary: 350000,
      midSalary: 450000,
      maxSalary: 550000,
      currencyCode: 'USD',
      description: 'VP & C-Suite',
      typicalStructure: 'EXECUTIVE-VARIABLE',
    },
  ],
};

const STORAGE_PREFIX = 'gp_salary_grades_';

export function getSalaryGradesForCountry(countryCode?: string): SalaryGradeBand[] {
  const code = (countryCode || 'IN').trim().toUpperCase();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const stored = localStorage.getItem(`${STORAGE_PREFIX}${code}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to defaults
    }
  }
  return DEFAULT_SALARY_GRADES[code] ?? DEFAULT_SALARY_GRADES.IN ?? [];
}

export function saveSalaryGradeForCountry(
  countryCode: string,
  grade: SalaryGradeBand,
  isEdit = false,
  originalGradeCode?: string,
): SalaryGradeBand[] {
  const code = (countryCode || 'IN').trim().toUpperCase();
  const current = [...getSalaryGradesForCountry(code)];

  if (isEdit) {
    const target = (originalGradeCode || grade.gradeCode).trim().toUpperCase();
    const idx = current.findIndex((g) => g.gradeCode.trim().toUpperCase() === target);
    if (idx >= 0) {
      current[idx] = grade;
    } else {
      current.push(grade);
    }
  } else {
    const target = grade.gradeCode.trim().toUpperCase();
    const idx = current.findIndex((g) => g.gradeCode.trim().toUpperCase() === target);
    if (idx >= 0) {
      current[idx] = grade;
    } else {
      current.push(grade);
    }
  }

  current.sort((a, b) => a.level - b.level);

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${code}`, JSON.stringify(current));
      window.dispatchEvent(
        new CustomEvent('gp_salary_grades_updated', { detail: { countryCode: code } }),
      );
    } catch {
      // ignore
    }
  }
  return current;
}

export function deleteSalaryGradeForCountry(
  countryCode: string,
  gradeCode: string,
): SalaryGradeBand[] {
  const code = (countryCode || 'IN').trim().toUpperCase();
  const target = gradeCode.trim().toUpperCase();
  const current = getSalaryGradesForCountry(code).filter(
    (g) => g.gradeCode.trim().toUpperCase() !== target,
  );

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${code}`, JSON.stringify(current));
      window.dispatchEvent(
        new CustomEvent('gp_salary_grades_updated', { detail: { countryCode: code } }),
      );
    } catch {
      // ignore
    }
  }
  return current;
}

export function resetSalaryGradesForCountry(countryCode: string): SalaryGradeBand[] {
  const code = (countryCode || 'IN').trim().toUpperCase();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}${code}`);
      window.dispatchEvent(
        new CustomEvent('gp_salary_grades_updated', { detail: { countryCode: code } }),
      );
    } catch {
      // ignore
    }
  }
  return DEFAULT_SALARY_GRADES[code] ?? DEFAULT_SALARY_GRADES.IN ?? [];
}

export function evaluateSalaryGradeBand(baseSalary: number, band: SalaryGradeBand) {
  const min = band.minSalary;
  const mid = band.midSalary;
  const max = band.maxSalary;
  const compaRatio = mid > 0 ? Math.round((baseSalary / mid) * 100) : 100;
  const rangePenetration =
    max > min
      ? Math.max(0, Math.min(100, Math.round(((baseSalary - min) / (max - min)) * 100)))
      : 50;

  if (baseSalary < min) {
    return {
      status: 'BelowMin' as const,
      tone: 'danger' as const,
      compaRatio,
      rangePenetration: 0,
      message: `Base salary (${baseSalary.toLocaleString()} ${band.currencyCode}) is below the minimum (${min.toLocaleString()} ${band.currencyCode}) for Grade ${band.gradeCode}.`,
    };
  }
  if (baseSalary > max) {
    return {
      status: 'AboveMax' as const,
      tone: 'warning' as const,
      compaRatio,
      rangePenetration: 100,
      message: `Base salary (${baseSalary.toLocaleString()} ${band.currencyCode}) exceeds the maximum (${max.toLocaleString()} ${band.currencyCode}) for Grade ${band.gradeCode}. Exceeds band maximum; requires HR VP approval.`,
    };
  }
  return {
    status: 'WithinRange' as const,
    tone: 'success' as const,
    compaRatio,
    rangePenetration,
    message: `Within Grade ${band.gradeCode} band (${min.toLocaleString()} – ${max.toLocaleString()} ${band.currencyCode}) · Compa-Ratio: ${compaRatio}% · Range Penetration: ${rangePenetration}%.`,
  };
}
