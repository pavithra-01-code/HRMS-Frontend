import type {
  GobActivityCategory,
  GobActivityType,
  GobCapabilityKey,
  GobStageActivityMapping,
  GobStageCapabilitiesConfig,
  GobStructuredStageConfig,
} from '../types/stageConfiguration.types';

export type GobActivityEditorMode =
  | 'formsTab'
  | 'documentsTab'
  | 'capabilityEditor'
  | 'finalReview';

export interface GobActivityDefinition {
  type: GobActivityType;
  code: string;
  label: string;
  shortLabel: string;
  category: GobActivityCategory;
  description: string;
  capabilityKey?: GobCapabilityKey;
  editorMode: GobActivityEditorMode;
  defaultVisibility: 'Candidate' | 'InternalHR' | 'Both';
  supportsOrdering: boolean;
  runtimeSupported: boolean;
}

export const GOB_ACTIVITY_CATEGORIES: GobActivityCategory[] = [
  'Forms & Data',
  'Documents',
  'Learning & Policies',
  'Verification & Consent',
  'Candidate Actions',
  'Custom Activities',
];

export const GOB_ACTIVITY_CATALOG: GobActivityDefinition[] = [
  {
    type: 'FORM',
    code: 'FORM',
    label: 'Dynamic Form & Sections',
    shortLabel: 'Dynamic Form',
    category: 'Forms & Data',
    description:
      'Configurable multi-section or repeatable forms (Basic Info, Contact, Address, Family, Education, Employment, Bank & Tax).',
    editorMode: 'formsTab',
    defaultVisibility: 'Candidate',
    supportsOrdering: true,
    runtimeSupported: true,
  },
  {
    type: 'DOCUMENT',
    code: 'DOCUMENT',
    label: 'Document Collection',
    shortLabel: 'Documents',
    category: 'Documents',
    description:
      'Configurable file uploads with front/back support, metadata (ID number, issue/expiry), format & size rules, and HR review.',
    editorMode: 'documentsTab',
    defaultVisibility: 'Candidate',
    supportsOrdering: true,
    runtimeSupported: true,
  },
  {
    type: 'POLICY',
    code: 'POLICY',
    label: 'Policy Reading & Acknowledgement',
    shortLabel: 'Policies',
    category: 'Learning & Policies',
    description:
      'Configurable company policies with reading time tracking, versioning, and timestamped candidate acknowledgement.',
    capabilityKey: 'policies',
    editorMode: 'capabilityEditor',
    defaultVisibility: 'Candidate',
    supportsOrdering: true,
    runtimeSupported: true,
  },
  {
    type: 'VIDEO',
    code: 'VIDEO',
    label: 'Video Learning',
    shortLabel: 'Videos',
    category: 'Learning & Policies',
    description:
      'Orientation and training videos with watch-percentage thresholds, resume tracking, and prerequisite gating.',
    capabilityKey: 'videos',
    editorMode: 'capabilityEditor',
    defaultVisibility: 'Candidate',
    supportsOrdering: true,
    runtimeSupported: true,
  },
  {
    type: 'QUIZ',
    code: 'QUIZ',
    label: 'Quiz / Assessment',
    shortLabel: 'Quiz',
    category: 'Learning & Policies',
    description:
      'Server-scored assessment with configurable question bank, passing threshold, max attempts, and HR override.',
    capabilityKey: 'quiz',
    editorMode: 'capabilityEditor',
    defaultVisibility: 'Candidate',
    supportsOrdering: true,
    runtimeSupported: true,
  },
  {
    type: 'PHOTO',
    code: 'PHOTO',
    label: 'Photo Capture / Upload',
    shortLabel: 'Photo',
    category: 'Verification & Consent',
    description:
      'Reusable passport/profile photograph upload (renders inline beside Candidate Registration or standalone on other stages).',
    capabilityKey: 'photo',
    editorMode: 'capabilityEditor',
    defaultVisibility: 'Candidate',
    supportsOrdering: true,
    runtimeSupported: true,
  },
  {
    type: 'VERIFICATION_CONSENT',
    code: 'VERIFICATION_CONSENT',
    label: 'Verification & Background Consent',
    shortLabel: 'Verification',
    category: 'Verification & Consent',
    description:
      'Candidate authorization consent plus HR-tracked verification checks (BGV, AECB, PCC, Compliance).',
    capabilityKey: 'verification',
    editorMode: 'capabilityEditor',
    defaultVisibility: 'Both',
    supportsOrdering: true,
    runtimeSupported: true,
  },
  {
    type: 'ESIGN',
    code: 'ESIGN',
    label: 'Electronic Signature (eSign)',
    shortLabel: 'eSign',
    category: 'Candidate Actions',
    description:
      'Native consent + electronic signature capture with signer identity, IP/user-agent audit, and timestamp.',
    capabilityKey: 'eSign',
    editorMode: 'capabilityEditor',
    defaultVisibility: 'Candidate',
    supportsOrdering: true,
    runtimeSupported: true,
  },
  {
    type: 'ACKNOWLEDGEMENT',
    code: 'ACKNOWLEDGEMENT',
    label: 'Candidate Declaration / Acknowledgement',
    shortLabel: 'Acknowledgement',
    category: 'Candidate Actions',
    description:
      'Configurable declaration text, checklist confirmations, typed name, and immutable audit trail.',
    capabilityKey: 'acknowledgement',
    editorMode: 'capabilityEditor',
    defaultVisibility: 'Candidate',
    supportsOrdering: true,
    runtimeSupported: true,
  },
  {
    type: 'FINAL_REVIEW',
    code: 'FINAL_REVIEW',
    label: 'Final Review & Submission Gate',
    shortLabel: 'Final Review',
    category: 'Candidate Actions',
    description:
      'Dynamic summary of all applicable stages, blocker checks (ignoring Not Applicable & optional stages), and final submit.',
    editorMode: 'finalReview',
    defaultVisibility: 'Candidate',
    supportsOrdering: false,
    runtimeSupported: true,
  },
  {
    type: 'TASK',
    code: 'TASK',
    label: 'Task Checklist (Candidate / HR / IT)',
    shortLabel: 'Tasks',
    category: 'Custom Activities',
    description:
      'Actionable task checklist with owner role, SLA days, candidate visibility control, and completion evidence.',
    capabilityKey: 'tasks',
    editorMode: 'capabilityEditor',
    defaultVisibility: 'Both',
    supportsOrdering: true,
    runtimeSupported: true,
  },
  {
    type: 'INTEGRATION',
    code: 'INTEGRATION',
    label: 'HRMS / External Integration Hook',
    shortLabel: 'Integration',
    category: 'Custom Activities',
    description:
      'Internal trigger configuration for Employee ID provisioning, Payroll setup, or downstream workforce sync.',
    capabilityKey: 'integration',
    editorMode: 'capabilityEditor',
    defaultVisibility: 'InternalHR',
    supportsOrdering: false,
    runtimeSupported: true,
  },
  {
    type: 'CUSTOM_ACTIVITY',
    code: 'CUSTOM_ACTIVITY',
    label: 'Custom Activity',
    shortLabel: 'Custom Activity',
    category: 'Custom Activities',
    description:
      'Configurable custom instructions and candidate confirmation step for bespoke onboarding needs.',
    capabilityKey: 'customActivity',
    editorMode: 'capabilityEditor',
    defaultVisibility: 'Candidate',
    supportsOrdering: true,
    runtimeSupported: true,
  },
];

export function getActivityDefinition(type: GobActivityType): GobActivityDefinition {
  return (
    GOB_ACTIVITY_CATALOG.find((a) => a.type === type) ??
    GOB_ACTIVITY_CATALOG[GOB_ACTIVITY_CATALOG.length - 1]
  );
}

export interface GobStageActivityProfile {
  profileKey: string;
  profileLabel: string;
  isCompositeSequence: boolean;
  coreActivities: GobActivityType[];
  optionalActivities: GobActivityType[];
  incompatibleReasons: Partial<Record<GobActivityType, string>>;
}

export function resolveStageActivityProfile(
  stageCode: string,
  stageType: string,
  candidateVisible = true,
): GobStageActivityProfile {
  const code = (stageCode || '').toUpperCase();
  const type = (stageType || '').toLowerCase();

  if (code === 'POLICIES' || type === 'policies') {
    return {
      profileKey: 'policies',
      profileLabel: 'Policies Acknowledgement',
      isCompositeSequence: false,
      coreActivities: ['POLICY'],
      optionalActivities: ['ACKNOWLEDGEMENT', 'DOCUMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
        VIDEO: 'Videos belong on the dedicated Videos stage.',
        QUIZ: 'Quiz belongs on the dedicated Quiz stage.',
      },
    };
  }

  if (code === 'VIDEOS' || type === 'videos') {
    return {
      profileKey: 'videos',
      profileLabel: 'Orientation Videos',
      isCompositeSequence: false,
      coreActivities: ['VIDEO'],
      optionalActivities: ['ACKNOWLEDGEMENT', 'DOCUMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
        POLICY: 'Policies belong on the dedicated Policies stage.',
        QUIZ: 'Quiz belongs on the dedicated Quiz stage.',
      },
    };
  }

  if (code === 'QUIZ' || type === 'quiz') {
    return {
      profileKey: 'quiz',
      profileLabel: 'Induction Quiz / Assessment',
      isCompositeSequence: false,
      coreActivities: ['QUIZ'],
      optionalActivities: ['ACKNOWLEDGEMENT', 'DOCUMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
        POLICY: 'Policies belong on the dedicated Policies stage.',
        VIDEO: 'Videos belong on the dedicated Videos stage.',
      },
    };
  }

  if (code.includes('INDUCTION') || type.includes('training') || type.includes('induction')) {
    return {
      profileKey: 'induction',
      profileLabel: 'Induction Composite Workflow',
      isCompositeSequence: true,
      coreActivities: ['POLICY', 'VIDEO', 'QUIZ'],
      optionalActivities: ['ACKNOWLEDGEMENT', 'ESIGN', 'DOCUMENT', 'TASK', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (code.includes('EDUCATION')) {
    return {
      profileKey: 'education',
      profileLabel: 'Education Qualifications & Certificates',
      isCompositeSequence: false,
      coreActivities: ['FORM', 'DOCUMENT'],
      optionalActivities: ['VERIFICATION_CONSENT', 'ACKNOWLEDGEMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (code.includes('EMPLOYMENT') || code.includes('EXPERIENCE')) {
    return {
      profileKey: 'employment',
      profileLabel: 'Employment History & Proofs',
      isCompositeSequence: false,
      coreActivities: ['FORM', 'DOCUMENT'],
      optionalActivities: ['VERIFICATION_CONSENT', 'ACKNOWLEDGEMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (code.includes('OFFER_ROLLOUT')) {
    return {
      profileKey: 'offer_rollout',
      profileLabel: 'Offer Rollout & Issuance',
      isCompositeSequence: false,
      coreActivities: ['DOCUMENT', 'TASK'],
      optionalActivities: ['ESIGN', 'FORM', 'ACKNOWLEDGEMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (code.includes('OFFER')) {
    return {
      profileKey: 'offer_acceptance',
      profileLabel: 'Offer Acceptance & Digital Sign-Off',
      isCompositeSequence: false,
      coreActivities: ['ESIGN', 'ACKNOWLEDGEMENT'],
      optionalActivities: ['DOCUMENT', 'POLICY', 'FORM', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (code.includes('PCC')) {
    return {
      profileKey: 'pcc_conditional',
      profileLabel: 'Conditional Police Clearance (PCC)',
      isCompositeSequence: false,
      coreActivities: ['DOCUMENT', 'VERIFICATION_CONSENT'],
      optionalActivities: ['TASK', 'ACKNOWLEDGEMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (code.includes('PHOTO') || type.includes('photo')) {
    return {
      profileKey: 'photo_capture',
      profileLabel: 'Photo Capture / Upload',
      isCompositeSequence: false,
      coreActivities: ['PHOTO'],
      optionalActivities: ['ACKNOWLEDGEMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Acknowledgement stage.',
      },
    };
  }

  if (code === 'ESIGN' || type === 'esign') {
    return {
      profileKey: 'esign',
      profileLabel: 'Electronic Signature (eSign)',
      isCompositeSequence: false,
      coreActivities: ['ESIGN'],
      optionalActivities: ['ACKNOWLEDGEMENT', 'DOCUMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Acknowledgement stage.',
      },
    };
  }

  if (code.includes('IDENTITY') || type.includes('document')) {
    return {
      profileKey: 'identity_documents',
      profileLabel: 'Identity Details & Document Collection',
      isCompositeSequence: false,
      coreActivities: ['FORM', 'DOCUMENT'],
      optionalActivities: ['PHOTO', 'VERIFICATION_CONSENT', 'ACKNOWLEDGEMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (code.includes('FINAL') || type === 'review') {
    return {
      profileKey: 'final_checklist',
      profileLabel: 'Final Review & Sign-Off',
      isCompositeSequence: false,
      coreActivities: ['FINAL_REVIEW', 'ACKNOWLEDGEMENT'],
      optionalActivities: ['ESIGN', 'TASK', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        QUIZ: 'Assessments should be configured in Induction or a dedicated training stage.',
      },
    };
  }

  if (code.includes('PROTECTION')) {
    return {
      profileKey: 'protection',
      profileLabel: 'Statutory Insurance & Protection',
      isCompositeSequence: false,
      coreActivities: ['TASK'],
      optionalActivities: ['DOCUMENT', 'VERIFICATION_CONSENT', 'ACKNOWLEDGEMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (code.includes('PAYROLL')) {
    return {
      profileKey: 'payroll_setup',
      profileLabel: 'Payroll & Statutory Bank Setup',
      isCompositeSequence: false,
      coreActivities: ['FORM', 'TASK'],
      optionalActivities: ['DOCUMENT', 'INTEGRATION', 'ACKNOWLEDGEMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (code.includes('EMPLOYEE_ID')) {
    return {
      profileKey: 'employee_id',
      profileLabel: 'Employee ID Provisioning',
      isCompositeSequence: false,
      coreActivities: ['TASK', 'INTEGRATION'],
      optionalActivities: ['FORM', 'DOCUMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (code.includes('CREDIT') || code.includes('AECB')) {
    return {
      profileKey: 'credit_check',
      profileLabel: 'Credit Bureau Verification (Manual / Adapter)',
      isCompositeSequence: false,
      coreActivities: ['VERIFICATION_CONSENT', 'TASK'],
      optionalActivities: ['INTEGRATION', 'DOCUMENT', 'ACKNOWLEDGEMENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (
    code.includes('COMPLIANCE') ||
    code.includes('BGV') ||
    code.includes('BACKGROUND') ||
    code.includes('VISA') ||
    type.includes('verification') ||
    type.includes('compliance')
  ) {
    return {
      profileKey: 'verification_compliance',
      profileLabel: 'Compliance & Verification',
      isCompositeSequence: false,
      coreActivities: ['VERIFICATION_CONSENT', 'TASK'],
      optionalActivities: ['DOCUMENT', 'POLICY', 'FORM', 'ACKNOWLEDGEMENT', 'ESIGN', 'INTEGRATION', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (code.includes('REGISTRATION') || code.includes('PERSONAL') || type === 'form') {
    return {
      profileKey: 'registration',
      profileLabel: 'Candidate Registration & Profile',
      isCompositeSequence: false,
      coreActivities: ['FORM'],
      optionalActivities: [
        'PHOTO',
        'DOCUMENT',
        'ACKNOWLEDGEMENT',
        'ESIGN',
        'POLICY',
        'VIDEO',
        'QUIZ',
        'CUSTOM_ACTIVITY',
      ],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review belongs on the Final Checklist / Review stage.',
      },
    };
  }

  if (
    !candidateVisible ||
    code.includes('IT_') ||
    code.includes('ADMIN') ||
    code.includes('PAYROLL') ||
    code.includes('EMPLOYEE_ID') ||
    code.includes('PROTECTION') ||
    type.includes('internal') ||
    type.includes('task')
  ) {
    return {
      profileKey: 'internal_operations',
      profileLabel: 'Operational & Internal Provisioning',
      isCompositeSequence: false,
      coreActivities: ['TASK'],
      optionalActivities: ['INTEGRATION', 'DOCUMENT', 'FORM', 'VERIFICATION_CONSENT', 'CUSTOM_ACTIVITY'],
      incompatibleReasons: {
        FINAL_REVIEW: 'Final Review is candidate-facing and belongs on the Final Checklist stage.',
      },
    };
  }

  // Custom Stage: supports full extensible registry
  return {
    profileKey: 'custom',
    profileLabel: 'Custom Configurable Stage',
    isCompositeSequence: false,
    coreActivities: [],
    optionalActivities: [
      'FORM',
      'DOCUMENT',
      'POLICY',
      'VIDEO',
      'QUIZ',
      'PHOTO',
      'ESIGN',
      'ACKNOWLEDGEMENT',
      'VERIFICATION_CONSENT',
      'TASK',
      'INTEGRATION',
      'CUSTOM_ACTIVITY',
    ],
    incompatibleReasons: {},
  };
}

export function createDefaultCapabilityPayload(key: GobCapabilityKey): Record<string, unknown> {
  switch (key) {
    case 'policies':
      return {
        enabled: true,
        required: true,
        order: 1,
        requireSequentialReading: false,
        acknowledgementWording: 'I have read, understood, and agree to comply with this policy.',
        policies: [],
      };
    case 'videos':
      return {
        enabled: true,
        required: true,
        order: 2,
        requirePoliciesFirst: true,
        videos: [],
      };
    case 'quiz':
      return {
        enabled: true,
        required: true,
        order: 3,
        title: 'Onboarding Assessment',
        description: 'Verify understanding of onboarding policies and orientation.',
        passingScorePercent: 80,
        maxAttempts: 3,
        requirePoliciesFirst: true,
        requireVideosFirst: true,
        allowHrOverride: true,
        questions: [],
      };
    case 'acknowledgement':
      return {
        enabled: true,
        required: true,
        order: 4,
        title: 'Candidate Acknowledgement',
        statementText: 'I confirm that the submitted information and documents are accurate.',
        requireTypedName: true,
        requireCheckbox: true,
        checklistItems: [],
      };
    case 'eSign':
      return {
        enabled: true,
        required: true,
        order: 5,
        documentTitle: 'Onboarding Declaration',
        documentSummary: '',
        consentText: 'By typing my legal name and signing below, I consent to electronically sign.',
        requireFullNameMatch: false,
        signerRole: 'Candidate',
      };
    case 'photo':
      return {
        enabled: true,
        required: true,
        order: 6,
        allowCameraCapture: true,
        allowUpload: true,
        allowedFormats: ['JPG', 'JPEG', 'PNG'],
        maxSizeMb: 5,
        instructions: 'Upload a recent passport-size photograph with a plain light background.',
      };
    case 'verification':
      return {
        enabled: true,
        required: true,
        order: 7,
        providerType: 'Manual',
        providerName: 'Internal Compliance',
        requireCandidateConsent: true,
        consentText: 'I authorize the company to perform the configured verification checks.',
        allowExceptionOverride: true,
        checks: [],
      };
    case 'tasks':
      return {
        enabled: true,
        required: true,
        order: 8,
        tasks: [],
      };
    case 'integration':
      return {
        enabled: true,
        required: false,
        order: 9,
        integrationType: 'EmployeeIdProvisioning',
        targetReference: 'HRMS Employee Directory',
        triggerMode: 'OnApproval',
        notes: '',
      };
    case 'customActivity':
      return {
        enabled: true,
        required: false,
        order: 10,
        title: 'Custom Onboarding Activity',
        description: '',
        instructions: '',
        requireConfirmation: true,
        requireAttachment: false,
      };
  }
}

/**
 * Compatibility adapter: reads persisted `config.activities` if present,
 * or derives a clean stage-aware activity list from legacy `capabilities`, `formFields`, and `documents`.
 */
export function resolveStageActivitiesFromConfig(
  stageCode: string,
  stageType: string,
  config: GobStructuredStageConfig,
  candidateVisible = true,
): GobStageActivityMapping[] {
  const profile = resolveStageActivityProfile(stageCode, stageType, candidateVisible);

  if (config.activities && config.activities.length > 0) {
    return [...config.activities].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  const caps = config.capabilities ?? {};
  const list: GobStageActivityMapping[] = [];
  const added = new Set<GobActivityType>();
  let order = 1;

  const pushActivity = (
    type: GobActivityType,
    enabled: boolean,
    mandatory: boolean,
    isCore: boolean,
    explicitOrder?: number,
    dependsOn?: string[] | null,
    displayNameOverride?: string,
  ) => {
    if (added.has(type)) return;
    added.add(type);
    const def = getActivityDefinition(type);
    list.push({
      activityId: `act-${type.toLowerCase()}`,
      activityType: type,
      activityCode: def.code,
      displayName: displayNameOverride || def.label,
      enabled,
      mandatory,
      isCore,
      sortOrder: explicitOrder && explicitOrder > 0 ? explicitOrder : order++,
      visibility: def.defaultVisibility,
      dependsOnActivityCodes: dependsOn && dependsOn.length > 0 ? dependsOn : null,
    });
  };

  // 1. Add stage core activities first
  for (const coreType of profile.coreActivities) {
    if (coreType === 'FORM') {
      pushActivity('FORM', true, true, true);
    } else if (coreType === 'DOCUMENT') {
      pushActivity('DOCUMENT', true, true, true);
    } else if (coreType === 'FINAL_REVIEW') {
      pushActivity('FINAL_REVIEW', true, true, true);
    } else if (coreType === 'POLICY') {
      const p = caps.policies;
      pushActivity('POLICY', p ? p.enabled : true, p ? p.required : true, true, p?.order || 1);
    } else if (coreType === 'VIDEO') {
      const v = caps.videos;
      const deps =
        (v ? v.requirePoliciesFirst : true) && (caps.policies ? caps.policies.enabled : true)
          ? ['POLICY']
          : null;
      pushActivity('VIDEO', v ? v.enabled : true, v ? v.required : true, true, v?.order || 2, deps);
    } else if (coreType === 'QUIZ') {
      const q = caps.quiz;
      const deps: string[] = [];
      if ((q ? q.requirePoliciesFirst : true) && (caps.policies ? caps.policies.enabled : true))
        deps.push('POLICY');
      if ((q ? q.requireVideosFirst : true) && (caps.videos ? caps.videos.enabled : true))
        deps.push('VIDEO');
      pushActivity(
        'QUIZ',
        q ? q.enabled : true,
        q ? q.required : true,
        true,
        q?.order || 3,
        deps,
        q?.title || undefined,
      );
    } else {
      const def = getActivityDefinition(coreType);
      const capObj = def.capabilityKey
        ? (caps[def.capabilityKey] as { enabled?: boolean; required?: boolean; order?: number } | null | undefined)
        : undefined;
      pushActivity(
        coreType,
        capObj ? Boolean(capObj.enabled) : true,
        capObj ? Boolean(capObj.required) : true,
        true,
        capObj?.order,
      );
    }
  }

  // 2. Preserve any already-configured optional forms/documents/capabilities from legacy config
  if (!added.has('FORM') && (config.formFields?.length ?? 0) > 0) {
    pushActivity('FORM', true, true, false);
  }
  if (!added.has('DOCUMENT') && (config.documents?.length ?? 0) > 0) {
    pushActivity('DOCUMENT', true, true, false);
  }

  const capMap: Array<[GobCapabilityKey, GobActivityType]> = [
    ['policies', 'POLICY'],
    ['videos', 'VIDEO'],
    ['quiz', 'QUIZ'],
    ['photo', 'PHOTO'],
    ['eSign', 'ESIGN'],
    ['acknowledgement', 'ACKNOWLEDGEMENT'],
    ['verification', 'VERIFICATION_CONSENT'],
    ['tasks', 'TASK'],
    ['integration', 'INTEGRATION'],
    ['customActivity', 'CUSTOM_ACTIVITY'],
  ];

  for (const [capKey, actType] of capMap) {
    const capObj = caps[capKey] as { enabled?: boolean; required?: boolean; order?: number } | null | undefined;
    if (capObj?.enabled && !added.has(actType)) {
      pushActivity(actType, true, Boolean(capObj.required), false, capObj.order);
    }
  }

  return list
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
}

export function isActivityConfigured(
  type: GobActivityType,
  config: GobStructuredStageConfig,
): { configured: boolean; summary: string } {
  const caps = config.capabilities ?? {};
  switch (type) {
    case 'FORM': {
      const fields = (config.formFields ?? []).filter((f) => f.enabled);
      const secs = (config.formSectionConfigs ?? []).filter((s) => s.enabled);
      return {
        configured: fields.length > 0,
        summary:
          fields.length > 0
            ? `${secs.length || config.formSections?.length || 1} section(s) · ${fields.length} field(s)`
            : 'No fields configured yet',
      };
    }
    case 'DOCUMENT': {
      const docs = (config.documents ?? []).filter((d) => d.enabled);
      return {
        configured: docs.length > 0,
        summary: docs.length > 0 ? `${docs.length} document requirement(s)` : 'No documents configured',
      };
    }
    case 'POLICY': {
      const n = caps.policies?.policies?.length ?? 0;
      return { configured: n > 0, summary: n > 0 ? `${n} policy item(s)` : 'Needs policy items' };
    }
    case 'VIDEO': {
      const n = caps.videos?.videos?.length ?? 0;
      return { configured: n > 0, summary: n > 0 ? `${n} video(s)` : 'Needs video item(s)' };
    }
    case 'QUIZ': {
      const n = caps.quiz?.questions?.length ?? 0;
      const linked = Boolean(caps.quiz?.linkedQuizGuid);
      return {
        configured: n > 0 || linked,
        summary:
          n > 0
            ? `${n} question(s) · Pass ${caps.quiz?.passingScorePercent ?? 80}%`
            : linked
              ? 'Linked HRMS quiz'
              : 'Needs quiz questions',
      };
    }
    case 'PHOTO':
      return {
        configured: Boolean(caps.photo),
        summary: caps.photo
          ? `Max ${caps.photo.maxSizeMb} MB · ${(caps.photo.allowedFormats ?? ['JPG', 'PNG']).join(', ')}`
          : 'Default photo rules',
      };
    case 'ESIGN':
      return {
        configured: Boolean(caps.eSign?.documentTitle),
        summary: caps.eSign?.documentTitle || 'Electronic signature',
      };
    case 'ACKNOWLEDGEMENT':
      return {
        configured: Boolean(caps.acknowledgement?.statementText),
        summary: caps.acknowledgement?.title || 'Declaration & checkbox',
      };
    case 'VERIFICATION_CONSENT': {
      const n = caps.verification?.checks?.length ?? 0;
      return {
        configured: Boolean(caps.verification),
        summary:
          n > 0
            ? `${n} check(s) · ${caps.verification?.providerName || 'Compliance'}`
            : caps.verification?.requireCandidateConsent
              ? 'Consent enabled'
              : 'Needs verification checks',
      };
    }
    case 'TASK': {
      const n = caps.tasks?.tasks?.length ?? 0;
      return { configured: n > 0, summary: n > 0 ? `${n} task(s)` : 'Needs checklist tasks' };
    }
    case 'INTEGRATION':
      return {
        configured: Boolean(caps.integration?.integrationType),
        summary: caps.integration
          ? `${caps.integration.integrationType} (${caps.integration.triggerMode})`
          : 'Not configured',
      };
    case 'CUSTOM_ACTIVITY':
      return {
        configured: Boolean(caps.customActivity?.title),
        summary: caps.customActivity?.title || 'Custom confirmation step',
      };
    case 'FINAL_REVIEW':
      return {
        configured: true,
        summary: 'Dynamic summary of all applicable candidate stages',
      };
  }
}

/**
 * Keeps `config.activities` AND legacy `config.capabilities` 100% synchronized
 * so existing runtime & publish validation always receive exact order, enabled, required & dependencies.
 */
export function syncActivitiesToStructuredConfig(
  config: GobStructuredStageConfig,
  nextActivities: GobStageActivityMapping[],
): GobStructuredStageConfig {
  const normalized = nextActivities.map((a, idx) => ({
    ...a,
    sortOrder: idx + 1,
  }));

  const nextCaps: GobStageCapabilitiesConfig = { ...(config.capabilities ?? {}) };

  const activeByCode = new Map(
    normalized.filter((a) => a.enabled).map((a) => [a.activityCode.toUpperCase(), a]),
  );

  for (const act of normalized) {
    const def = getActivityDefinition(act.activityType);
    if (!def.capabilityKey) continue;

    const existing = nextCaps[def.capabilityKey] as Record<string, unknown> | null | undefined;
    const base =
      existing ?? (act.enabled || act.isCore ? createDefaultCapabilityPayload(def.capabilityKey) : null);
    if (!base) continue;

    const updated: Record<string, unknown> = {
      ...base,
      enabled: act.enabled,
      required: act.mandatory,
      order: act.sortOrder,
    };

    // Keep legacy Induction dependency booleans synchronized with explicit DependsOnActivityCodes
    if (def.capabilityKey === 'videos') {
      const deps = (act.dependsOnActivityCodes ?? []).map((d) => d.toUpperCase());
      updated.requirePoliciesFirst = deps.includes('POLICY') && activeByCode.has('POLICY');
    }
    if (def.capabilityKey === 'quiz') {
      const deps = (act.dependsOnActivityCodes ?? []).map((d) => d.toUpperCase());
      updated.requirePoliciesFirst = deps.includes('POLICY') && activeByCode.has('POLICY');
      updated.requireVideosFirst = deps.includes('VIDEO') && activeByCode.has('VIDEO');
    }

    (nextCaps as Record<string, unknown>)[def.capabilityKey] = updated;
  }

  return {
    ...config,
    activities: normalized,
    capabilities: nextCaps,
  };
}
