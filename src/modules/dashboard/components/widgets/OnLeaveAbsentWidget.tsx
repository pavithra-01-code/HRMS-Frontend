import { CalendarX2 } from 'lucide-react';

import { OrganisationKpi } from '../OrganisationKpi';

export default function OnLeaveAbsentWidget() {
  return (
    <OrganisationKpi
      metric="onLeaveAbsent"
      label="On Leave & Absent"
      icon={CalendarX2}
      tone="warning"
      invertChange
    />
  );
}
