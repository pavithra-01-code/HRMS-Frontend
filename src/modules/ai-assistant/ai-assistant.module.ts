import { Bot } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { AI_ROUTES } from './constants/aiPolicies.constants';

/** SA-9 AI Agent Policies: which AI features run, for whom, on what data and within what limits. */
export const aiAssistantModule = defineModule({
  key: 'ai-assistant',
  name: 'AI Assistant',
  description: 'Policies, data access, guardrails and usage for the HR AI assistant.',
  basePath: AI_ROUTES.policies,
  icon: Bot,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.AI),
  accessPermissions: [PERMISSIONS.AI.MANAGE_POLICIES],
  navigation: [
    {
      key: 'ai-assistant.policies',
      label: 'AI Agent Policies',
      path: AI_ROUTES.policies,
      permission: PERMISSIONS.AI.MANAGE_POLICIES,
    },
  ],
  routes: () => import('./routes/aiAssistant.routes'),
});
