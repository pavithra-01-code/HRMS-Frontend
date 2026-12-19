import { EmployeeAssetHandoverPage } from '@/modules/offboarding/pages/EmployeeAssetHandoverPage';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';
import { SectionCard } from '../components/SectionCard';

function AssetHandoverScreen() {
  return <EmployeeAssetHandoverPage Shell={MemberScreen} Section={SectionCard} />;
}

export default memberOnly(AssetHandoverScreen);
