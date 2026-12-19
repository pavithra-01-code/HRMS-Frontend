import type { ClientOverride } from '@/types/client/client.types';

import { acmeConfig } from './acme.config';
import { acmeExtensions } from './extensions';

const acmeOverride: ClientOverride = { config: acmeConfig, extensions: acmeExtensions };

export default acmeOverride;
