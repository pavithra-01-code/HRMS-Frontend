import { UserCheck } from 'lucide-react';

import { OrganisationKpi } from '../OrganisationKpi';

export default function PresentTodayWidget() {
  return (
    <OrganisationKpi metric="presentToday" label="Present Today" icon={UserCheck} tone="success" />
  );
}
