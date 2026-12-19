import { Fragment, lazy, Suspense, type ComponentType, type ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import type {
  ExtensionContribution,
  ExtensionPoint,
  ExtensionPropsMap,
} from '@/config/module.types';
import { useExtensions } from '@/hooks/modules/useExtensions';

// One lazy component per contribution key, created once so React keeps its state.
const lazyCache = new Map<string, ComponentType<never>>();

function getLazy<P extends ExtensionPoint>(extension: ExtensionContribution<P>) {
  let component = lazyCache.get(extension.key);
  if (!component) {
    component = lazy(extension.load) as ComponentType<never>;
    lazyCache.set(extension.key, component);
  }
  return component as ComponentType<ExtensionPropsMap[P]>;
}

interface ExtensionRendererProps<P extends ExtensionPoint> {
  extension: ExtensionContribution<P>;
  props: ExtensionPropsMap[P];
  fallback?: ReactNode;
}

export function ExtensionRenderer<P extends ExtensionPoint>({
  extension,
  props,
  fallback = <Skeleton className="h-32 w-full" />,
}: ExtensionRendererProps<P>) {
  const Component = getLazy(extension);
  return (
    <Suspense fallback={fallback}>
      {/* Identity is stable: lazyCache creates one component per extension key. */}
      {/* eslint-disable-next-line react-hooks/static-components */}
      <Component {...props} />
    </Suspense>
  );
}

interface ExtensionSlotProps<P extends ExtensionPoint> {
  point: P;
  props: ExtensionPropsMap[P];
  /** Rendered when nothing is contributed to this point. */
  empty?: ReactNode;
  /** Wraps each contribution, e.g. in a grid cell. */
  wrap?: (node: ReactNode, extension: ExtensionContribution<P>) => ReactNode;
}

/** Renders every contribution registered by active modules and the client for `point`. */
export function ExtensionSlot<P extends ExtensionPoint>({
  point,
  props,
  empty = null,
  wrap = (node) => node,
}: ExtensionSlotProps<P>) {
  const extensions = useExtensions(point);
  if (extensions.length === 0) return <>{empty}</>;

  return (
    <>
      {extensions.map((extension) => (
        <Fragment key={extension.key}>
          {wrap(<ExtensionRenderer extension={extension} props={props} />, extension)}
        </Fragment>
      ))}
    </>
  );
}
