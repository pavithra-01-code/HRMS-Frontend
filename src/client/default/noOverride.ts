import type { ClientOverride } from '@/types/client/client.types';

/** Bundled as "@client-override" when VITE_CLIENT_ID=default. */
const noOverride: ClientOverride = { config: {}, extensions: [] };

export default noOverride;
