import AccessControlWorkspace from '@/roles/super-admin/access/AccessControlWorkspace';

/** Module fallback Access Control — same live workspace as Settings. */
export default function AccessControlPage() {
  return <AccessControlWorkspace initialTab="roles" />;
}
