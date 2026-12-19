import { CUSTOM_MODULE_LIMITS, type AddOnView } from '../constants/addOns.constants';
import type { AddOn } from '../types/addOns.types';

/** "Visitor & Gate Pass (v2)" becomes "visitor-and-gate-pass-v2": a valid custom module key. */
export function slugifyModuleKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^[^a-z]+/, '')
    .slice(0, CUSTOM_MODULE_LIMITS.keyMax)
    .replace(/-+$/, '');
}

/** What an add-on costs per month; only installed, enabled add-ons are billed. */
export const monthlyCost = (addOn: AddOn, employees: number) =>
  addOn.installed && addOn.enabled ? addOn.pricePerEmployee * employees : 0;

export const totalMonthlyCost = (addOns: readonly AddOn[], employees: number) =>
  addOns.reduce((total, addOn) => total + monthlyCost(addOn, employees), 0);

export function inAddOnView(view: AddOnView, addOn: AddOn): boolean {
  if (view === 'INSTALLED') return addOn.installed;
  if (view === 'AVAILABLE') return !addOn.installed;
  return true;
}

/** Installed first, then the best rated. */
export const byInstalledThenRating = (a: AddOn, b: AddOn) =>
  Number(b.installed) - Number(a.installed) || b.rating - a.rating;
