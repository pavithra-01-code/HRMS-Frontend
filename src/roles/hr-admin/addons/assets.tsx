/** Live asset operations — wired to `/api/v1/assets`. */
import AssetsDeskPage from '@/modules/assets-ops/pages/AssetsDeskPage';

export function AssetDashboardPage() {
  return <AssetsDeskPage section="dashboard" />;
}

export function AssetRequestsPage() {
  return <AssetsDeskPage section="requests" />;
}

export function AssetRegisterPage() {
  return <AssetsDeskPage section="register" />;
}

export function AssetCategoriesPage() {
  return <AssetsDeskPage section="categories" />;
}

export function AssetFulfilmentPage() {
  return <AssetsDeskPage section="fulfilment" />;
}

export function AssetAllocationsPage() {
  return <AssetsDeskPage section="allocations" />;
}

export function AssetReturnsPage() {
  return <AssetsDeskPage section="returns" />;
}

export function AssetApprovalsPage() {
  return <AssetsDeskPage section="approvals" />;
}
