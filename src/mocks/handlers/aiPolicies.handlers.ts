import {
  AI_ENDPOINTS,
  AI_FEATURE_META,
  AI_FEATURES,
} from '@/modules/ai-assistant/constants/aiPolicies.constants';
import type {
  AiPolicy,
  AiPolicyVersion,
  FlaggedConversation,
} from '@/modules/ai-assistant/types/aiPolicies.types';
import { formatTokens } from '@/modules/ai-assistant/utils/aiBudget';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  AI_PROVIDER,
  createAiPolicy,
  createAiPolicyHistory,
  createAiUsage,
  createFlaggedConversations,
} from '../data/aiPolicies';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

let policy: AiPolicy = createAiPolicy();
let history: AiPolicyVersion[] = createAiPolicyHistory();
let flags: FlaggedConversation[] = createFlaggedConversations();
const usage = createAiUsage();

const overview = () => ({ provider: AI_PROVIDER, policy, history, usage, flags });

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** One line for the version history, e.g. "Payslip explainer turned on; usage limits changed." */
function describeChanges(previous: AiPolicy, next: AiPolicy): string {
  const changes: string[] = [];
  for (const key of AI_FEATURES) {
    const before = previous.features.find((feature) => feature.key === key);
    const after = next.features.find((feature) => feature.key === key);
    if (!before || !after) continue;
    const label = AI_FEATURE_META[key].label;
    if (before.enabled !== after.enabled) {
      changes.push(`${label} turned ${after.enabled ? 'on' : 'off'}`);
    } else if (!same(before.roles, after.roles)) {
      changes.push(`${label} roles changed`);
    }
  }
  if (!same(previous.scopes, next.scopes) || previous.redactPii !== next.redactPii) {
    changes.push('data access changed');
  }
  if (!same(previous.guardrails, next.guardrails)) changes.push('guardrails updated');
  if (!same(previous.limits, next.limits)) changes.push('usage limits changed');
  if (changes.length === 0) return 'Saved without changes.';
  const text = changes.join('; ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

function invalid(fieldErrors: Record<string, string>): never {
  throw new MockHttpError(422, { code: 'VALIDATION', message: 'Validation failed', fieldErrors });
}

export const aiPoliciesHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: AI_ENDPOINTS.overview,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.AI.MANAGE_POLICIES);
      return { data: overview() };
    },
  },
  {
    method: 'PUT',
    path: AI_ENDPOINTS.policy,
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.AI.MANAGE_POLICIES);
      const next = request.body as AiPolicy;
      if (next.scopes.SALARY_DATA && !next.redactPii) {
        invalid({ redactPii: 'Keep PII redaction on while salary data is shared' });
      }
      if (next.limits.monthlyTokenBudget < usage.tokensUsedThisMonth) {
        invalid({
          'limits.monthlyTokenBudget': `Already ${formatTokens(usage.tokensUsedThisMonth)} tokens used this month`,
        });
      }
      const version: AiPolicyVersion = {
        version: (history[0]?.version ?? 0) + 1,
        updatedBy: user.fullName,
        updatedAt: new Date().toISOString(),
        summary: describeChanges(policy, next),
      };
      policy = next;
      history = [version, ...history];
      return { data: overview() };
    },
  },
  {
    method: 'POST',
    path: AI_ENDPOINTS.reviewFlag(':flagId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.AI.MANAGE_POLICIES);
      const flag = flags.find((item) => item.id === request.params.flagId);
      if (!flag) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Conversation not found' });
      }
      if (flag.status === 'REVIEWED') {
        throw new MockHttpError(409, { code: 'CONFLICT', message: 'Already reviewed' });
      }
      const reviewed: FlaggedConversation = {
        ...flag,
        status: 'REVIEWED',
        reviewedBy: user.fullName,
      };
      flags = flags.map((item) => (item === flag ? reviewed : item));
      return { data: reviewed };
    },
  },
];
