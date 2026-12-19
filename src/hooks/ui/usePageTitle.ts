import { useEffect } from 'react';

import { useT } from '@/i18n/useTranslate';
import { useClientConfig } from '@/stores/client/client.store';

export function usePageTitle(title: string): void {
  const { productName } = useClientConfig().branding;
  const t = useT();
  const translated = t(title);

  useEffect(() => {
    document.title = `${translated} · ${productName}`;
    return () => {
      document.title = productName;
    };
  }, [translated, productName]);
}
