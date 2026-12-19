import { BriefcaseBusiness } from 'lucide-react';

import { OrganisationKpi } from '../OrganisationKpi';

export default function OpenPositionsWidget() {
  return (
    <OrganisationKpi
      metric="openPositions"
      label="Open Positions"
      icon={BriefcaseBusiness}
      tone="info"
    />
  );
}
