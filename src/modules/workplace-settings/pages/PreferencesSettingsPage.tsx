import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useT } from '@/i18n/useTranslate';
import { useUiStore, type TableView } from '@/stores/ui/ui.store';
import { cn } from '@/utils/cn';

/** Keyboard, sidebar and table preferences from ui.store. */
export default function PreferencesSettingsPage() {
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);
  const reduceMotion = useUiStore((state) => state.reduceMotion);
  const setReduceMotion = useUiStore((state) => state.setReduceMotion);
  const tableView = useUiStore((state) => state.tableView);
  const setTableView = useUiStore((state) => state.setTableView);
  const t = useT();
  usePageTitle(t('Preferences'));

  const listOptions: { value: TableView; label: string }[] = [
    { value: 'grid', label: 'Cards' },
    { value: 'table', label: 'Table' },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('Preferences')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('Defaults for navigation, lists and motion on this browser.')}
        </p>
      </div>

      <div className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
        <div>
          <p className="text-sm font-semibold">{t('Keyboard shortcuts')}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t('Ctrl/⌘ K opens search. Ctrl/⌘ S toggles full screen when supported.')}
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold">{t('Lists open as')}</p>
          <div className="grid grid-cols-2 gap-1 rounded-xl border p-1">
            {listOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground',
                  tableView === option.value && 'bg-primary/12 font-semibold text-primary',
                )}
                aria-pressed={tableView === option.value}
                onClick={() => setTableView(option.value)}
              >
                {t(option.label)}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y rounded-xl border">
          <div className="flex items-center justify-between gap-3 p-3">
            <Label htmlFor="pref-sidebar" className="flex-col items-start gap-0.5">
              <span className="text-sm font-medium">{t('Show the sidebar')}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {t('Keep the menu open on wide screens')}
              </span>
            </Label>
            <Switch id="pref-sidebar" checked={sidebarOpen} onCheckedChange={setSidebarOpen} />
          </div>
          <div className="flex items-center justify-between gap-3 p-3">
            <Label htmlFor="pref-motion" className="flex-col items-start gap-0.5">
              <span className="text-sm font-medium">{t('Reduce motion')}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {t('Turn off page and menu animations')}
              </span>
            </Label>
            <Switch id="pref-motion" checked={reduceMotion} onCheckedChange={setReduceMotion} />
          </div>
        </div>
      </div>
    </div>
  );
}
