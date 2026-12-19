import { CategoryTag } from './CategoryTag';
import { DEFAULT_DEPARTMENT_ICON, DEPARTMENT_ICONS, type DepartmentIcon } from './departmentIcons';
import { toneFor } from './tones';

interface DepartmentTagProps {
  departmentId: string;
  name: string;
  icon?: DepartmentIcon;
  className?: string;
}

/** A department in its consistent colour, matching the sidebar and charts. */
export function DepartmentTag({ departmentId, name, icon, className }: DepartmentTagProps) {
  return (
    <CategoryTag
      label={name}
      icon={DEPARTMENT_ICONS[icon ?? DEFAULT_DEPARTMENT_ICON].icon}
      tone={toneFor(departmentId)}
      className={className}
    />
  );
}
