import { EmployeeExitDocumentsPage } from '@/modules/offboarding/pages/EmployeeExitDocumentsPage';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';
import { SectionCard } from '../components/SectionCard';

function ExitDocumentsScreen() {
  return <EmployeeExitDocumentsPage Shell={MemberScreen} Section={SectionCard} />;
}

export default memberOnly(ExitDocumentsScreen);
