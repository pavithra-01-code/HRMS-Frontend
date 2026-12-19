import AccessControlWorkspace from '../access/AccessControlWorkspace';

/** Super Admin Access Control — roles & permissions, then users. */
export default function AccessControl() {
  return <AccessControlWorkspace initialTab="roles" />;
}
