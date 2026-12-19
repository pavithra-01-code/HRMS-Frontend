import {
  OFFER_ACTION_META,
  OFFER_ACTIONS,
  type OfferAction,
} from '../constants/recruitment.constants';
import type { Offer } from '../types/recruitment.types';

/** What can be done to an offer from its current status. */
export const actionsFor = (offer: Offer): OfferAction[] =>
  OFFER_ACTIONS.filter((action) => OFFER_ACTION_META[action].from.includes(offer.status));
