import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router';

import { DetailList } from '@/components/common/DetailList';
import { PersonCell } from '@/components/common/PersonCell';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { EMPLOYEE_ROUTES } from '@/modules/employee';

import type { OrgPerson } from '../types/organization.types';

interface PersonSheetProps {
  person: OrgPerson | null;
  people: OrgPerson[];
  onOpenChange: (open: boolean) => void;
  onSelect: (person: OrgPerson) => void;
}

export function PersonSheet({ person, people, onOpenChange, onSelect }: PersonSheetProps) {
  const format = useFormatters();
  const manager = person && people.find((candidate) => candidate.id === person.managerId);
  const reports = person ? people.filter((candidate) => candidate.managerId === person.id) : [];

  return (
    <SideSheet
      open={person !== null}
      onOpenChange={onOpenChange}
      header={
        person && (
          <PreviewableEmployeeAvatar
            name={person.fullName}
            src={person.avatarUrl}
            size="lg"
            employee={person}
            designation={person.designation}
          />
        )
      }
      title={person?.fullName}
      description={person && `${person.designation} · ${person.departmentName}`}
      footer={
        person && (
          <Button asChild>
            <Link to={EMPLOYEE_ROUTES.detail(person.id)}>View full profile</Link>
          </Button>
        )
      }
    >
      {person && (
        <>
          <div className="flex flex-wrap gap-2">
            {[
              { icon: Mail, value: person.workEmail },
              { icon: Phone, value: person.phone },
              { icon: MapPin, value: person.location },
            ].map(
              ({ icon: Icon, value }) =>
                value && (
                  <span
                    key={value}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1.5 text-xs"
                  >
                    <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="truncate">{value}</span>
                  </span>
                ),
            )}
          </div>

          <SheetSection title="Details">
            <DetailList
              items={[
                { label: 'Employee code', value: person.code },
                { label: 'Department', value: person.departmentName },
                { label: 'Joined', value: format.date(person.dateOfJoining) },
                { label: 'Direct reports', value: String(reports.length) },
              ]}
            />
          </SheetSection>

          {manager && (
            <SheetSection title="Reports to">
              <button
                type="button"
                onClick={() => onSelect(manager)}
                className="w-full rounded-lg border p-3 text-left transition-colors hover:bg-muted"
              >
                <PersonCell
                  name={manager.fullName}
                  avatarUrl={manager.avatarUrl}
                  subtitle={manager.designation}
                />
              </button>
            </SheetSection>
          )}

          {reports.length > 0 && (
            <SheetSection title={`Direct reports · ${reports.length}`}>
              <ul className="divide-y rounded-lg border">
                {reports.map((report) => (
                  <li key={report.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(report)}
                      className="w-full p-3 text-left transition-colors hover:bg-muted"
                    >
                      <PersonCell
                        name={report.fullName}
                        avatarUrl={report.avatarUrl}
                        subtitle={report.designation}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </SheetSection>
          )}
        </>
      )}
    </SideSheet>
  );
}
