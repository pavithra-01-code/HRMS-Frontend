import { Fragment } from 'react';
import { Link, useMatches } from 'react-router';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import type { AppRouteHandle } from '@/config/module.types';
import { flattenNavigation, useNavigation } from '@/hooks/modules/useNavigation';
import { useT } from '@/i18n/useTranslate';

/**
 * Built from the `breadcrumb` of each matched route's handle. A path that is in the user's
 * sidebar uses the sidebar's label, so role names ("My Team") carry through. A single crumb
 * would only repeat the page title, so nested screens alone show the trail.
 */
export function Breadcrumbs({ className }: { className?: string }) {
  const t = useT();
  const navLabels = new Map(
    flattenNavigation(useNavigation()).map((item) => [item.path, item.label]),
  );

  const crumbs = useMatches()
    .map((match) => {
      const label = (match.handle as AppRouteHandle | undefined)?.breadcrumb;
      return { path: match.pathname, label: label && (navLabels.get(match.pathname) ?? t(label)) };
    })
    .filter((crumb): crumb is { path: string; label: string } => Boolean(crumb.label));

  if (crumbs.length < 2) return null;

  return (
    <Breadcrumb className={className}>
      <BreadcrumbList>
        {crumbs.map((crumb, index) => (
          <Fragment key={crumb.path}>
            {index > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {index === crumbs.length - 1 ? (
                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink asChild>
                  <Link to={crumb.path}>{crumb.label}</Link>
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
