import type { ReactNode } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import type { EmployeeProfileSectionId } from '../../constants/employeeProfile.constants';
import type { EmployeeProfileDisplay } from '../../utils/buildEmployeeProfileDisplay';
import { ProfileFieldGroups } from './ProfileFieldGroup';

const SECTION_COPY: Record<
  EmployeeProfileSectionId,
  { title: string; description: string }
> = {
  personal: {
    title: 'Personal information',
    description: 'Contact, demographics and addresses',
  },
  professional: {
    title: 'Professional information',
    description: 'Role, department and employment details',
  },
  identity: {
    title: 'Identity & documents',
    description: 'Government IDs verified by HR',
  },
  family: {
    title: 'Family / dependents',
    description: 'Dependents for benefits and insurance',
  },
  references: {
    title: 'References',
    description: 'Professional references on file',
  },
  experience: {
    title: 'Work experience',
    description: 'Prior employment history',
  },
  education: {
    title: 'Education',
    description: 'Degrees and certifications',
  },
  skills: {
    title: 'Skills',
    description: 'Skills recorded on your profile',
  },
  training: {
    title: 'Training & certification',
    description: 'Mandatory and optional learning',
  },
  bank: {
    title: 'Bank & tax',
    description: 'Payout account and statutory IDs',
  },
  documents: {
    title: 'Documents',
    description: 'Files HR holds on your record',
  },
  emergency: {
    title: 'Emergency contacts',
    description: 'Who to reach in an emergency',
  },
  history: {
    title: 'History',
    description: 'Recent profile and job changes',
  },
};

function groupsForSection(
  profile: EmployeeProfileDisplay,
  sectionId: EmployeeProfileSectionId,
) {
  switch (sectionId) {
    case 'personal':
      return profile.personal;
    case 'professional':
      return profile.professional;
    case 'identity':
      return profile.identity;
    case 'family':
      return profile.family;
    case 'references':
      return profile.references;
    case 'experience':
      return profile.experience;
    case 'education':
      return profile.education;
    case 'skills':
      return profile.skills;
    case 'training':
      return profile.training;
    case 'bank':
      return profile.bank;
    case 'documents':
      return profile.documents;
    case 'emergency':
      return profile.emergency;
    case 'history':
      return profile.history;
    default:
      return profile.personal;
  }
}

interface ProfileSectionPanelProps {
  profile: EmployeeProfileDisplay;
  sectionId: EmployeeProfileSectionId;
  action?: ReactNode;
}

export function ProfileSectionPanel({ profile, sectionId, action }: ProfileSectionPanelProps) {
  const copy = SECTION_COPY[sectionId];
  const groups = groupsForSection(profile, sectionId);

  return (
    <Card className="min-w-0 flex-1">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-base">{copy.title}</CardTitle>
          <CardDescription className="text-[13px]">{copy.description}</CardDescription>
        </div>
        {action}
      </CardHeader>
      <CardContent>
        <ProfileFieldGroups groups={groups} />
      </CardContent>
    </Card>
  );
}
