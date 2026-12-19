import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useT } from '@/i18n/useTranslate';
import { LANGUAGE_OPTIONS } from '@/modules/settings/constants/system.constants';
import { useUiStore } from '@/stores/ui/ui.store';

/** Personal display language — persisted in ui.store (client-only). */
export default function GeneralSettingsPage() {
  const language = useUiStore((state) => state.language);
  const setLanguage = useUiStore((state) => state.setLanguage);
  const t = useT();
  usePageTitle(t('General'));

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('General')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('Language and locale preferences for this browser.')}
        </p>
      </div>

      <div className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
        <div className="space-y-2">
          <Label htmlFor="settings-language">{t('Language')}</Label>
          <Select
            value={language ?? 'browser'}
            onValueChange={(value) => setLanguage(value === 'browser' ? null : value)}
          >
            <SelectTrigger id="settings-language" className="w-full max-w-sm">
              <SelectValue placeholder={t('Follow browser')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="browser">{t('Follow browser')}</SelectItem>
              {LANGUAGE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {t('Saved on this device. Organisation regional defaults are managed under System when you have access.')}
          </p>
        </div>
      </div>
    </div>
  );
}
