import aetramMark from '@/assets/images/brand/aetram-mark.png';
import tealvueLogo from '@/assets/images/brand/tealvue-logo.png';
import zillionLogo from '@/assets/images/brand/zillion-logo.png';

export interface CompanyOption {
  id: string;
  name: string;
  /** Square mark; companies without one show their initials. */
  logo?: string;
  initials: string;
}

export const COMPANIES: CompanyOption[] = [
  { id: 'aetram', name: 'Aetram', logo: aetramMark, initials: 'AE' },
  { id: 'zillion', name: 'Zillion Technology', logo: zillionLogo, initials: 'ZT' },
  { id: 'tealvue', name: 'TealVue', logo: tealvueLogo, initials: 'TV' },
];
