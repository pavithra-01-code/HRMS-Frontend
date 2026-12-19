import type { LucideIcon } from 'lucide-react';
import {
  Award,
  Briefcase,
  FileText,
  GraduationCap,
  History,
  IdCard,
  Landmark,
  Phone,
  Sparkles,
  User,
  UserPlus,
  Users,
} from 'lucide-react';

export type EmployeeProfileSectionId =
  | 'personal'
  | 'professional'
  | 'identity'
  | 'family'
  | 'references'
  | 'experience'
  | 'education'
  | 'skills'
  | 'training'
  | 'bank'
  | 'documents'
  | 'emergency'
  | 'history';

export interface EmployeeProfileNavItem {
  id: EmployeeProfileSectionId;
  label: string;
  icon: LucideIcon;
  /** Demo completion % shown in the sidebar. */
  completion: number;
}

/** Sidebar sections — aligned to E-12 My Profile reference. */
export const EMPLOYEE_PROFILE_NAV: readonly EmployeeProfileNavItem[] = [
  { id: 'personal', label: 'Personal', icon: User, completion: 100 },
  { id: 'professional', label: 'Professional', icon: Briefcase, completion: 100 },
  { id: 'identity', label: 'Identity & Documents', icon: IdCard, completion: 100 },
  { id: 'family', label: 'Family / Dependents', icon: Users, completion: 50 },
  { id: 'references', label: 'References', icon: UserPlus, completion: 0 },
  { id: 'experience', label: 'Work Experience', icon: Briefcase, completion: 100 },
  { id: 'education', label: 'Education', icon: GraduationCap, completion: 100 },
  { id: 'skills', label: 'Skills', icon: Sparkles, completion: 80 },
  { id: 'training', label: 'Training & Certification', icon: Award, completion: 40 },
  { id: 'bank', label: 'Bank & Tax', icon: Landmark, completion: 100 },
  { id: 'documents', label: 'Documents', icon: FileText, completion: 75 },
  { id: 'emergency', label: 'Emergency Contacts', icon: Phone, completion: 100 },
  { id: 'history', label: 'History', icon: History, completion: 100 },
] as const;

export const PROFILE_COMPLETION_DEMO = 78;
