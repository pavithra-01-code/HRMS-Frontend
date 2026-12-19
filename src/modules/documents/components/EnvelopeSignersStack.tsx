import { AvatarStack } from '@/components/common/AvatarStack';
import { useEmployeePreview } from '@/modules/employee';

import type { Signer } from '../types/documents.types';

export function EnvelopeSignersStack({ signers, max = 3 }: { signers: Signer[]; max?: number }) {
  const { openPreview } = useEmployeePreview();

  return (
    <AvatarStack
      people={signers.map((signer) => ({
        id: signer.id,
        fullName: signer.fullName,
        avatarUrl: signer.avatarUrl,
      }))}
      max={max}
      interactive
      onPersonClick={(person) => {
        const signer = signers.find((item) => item.id === person.id);
        openPreview({
          fullName: person.fullName,
          avatarUrl: person.avatarUrl,
          designation: signer?.role ?? 'Signer',
        });
      }}
    />
  );
}
