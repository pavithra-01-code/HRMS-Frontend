import type { Envelope } from '../types/documents.types';

export const signedCount = (envelope: Envelope) =>
  envelope.signers.filter((signer) => signer.status === 'SIGNED').length;
