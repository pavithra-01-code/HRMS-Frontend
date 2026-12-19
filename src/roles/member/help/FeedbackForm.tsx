import { EmployeeExitFeedbackPage } from '@/modules/offboarding/pages/EmployeeExitFeedbackPage';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';
import { SectionCard } from '../components/SectionCard';

function FeedbackFormScreen() {
  return <EmployeeExitFeedbackPage Shell={MemberScreen} Section={SectionCard} />;
}

export default memberOnly(FeedbackFormScreen);
