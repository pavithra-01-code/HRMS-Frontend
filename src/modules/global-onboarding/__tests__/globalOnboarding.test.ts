import { describe, expect, it } from 'vitest';

import { onboardingModule } from '@/modules/onboarding/onboarding.module';

import {
  GLOBAL_ONBOARDING_ROUTES,
  STAGE_CONFIG_TABS,
  STAGE_ICON_OPTIONS,
  STAGE_OWNER_OPTIONS,
} from '../constants/globalOnboarding.constants';
import { globalOnboardingModule } from '../global-onboarding.module';
import { gobAssignmentKeys } from '../hooks/useCandidateAssignments';
import { globalOnboardingKeys } from '../hooks/useGlobalOnboarding';
import {
  CONDITION_OPERATORS,
  createEmptyStructuredConfig,
  FORM_FIELD_TYPES,
  GOB_CAPABILITY_REGISTRY,
  STAGE_TYPE_OPTIONS,
} from '../types/stageConfiguration.types';
import { resolveVisibleMappedSections } from '../components/FlowStageConfigurationPanel';
import { globalOnboardingPortalRoutes } from '../routes/globalOnboardingPortal.routes';
import { globalOnboardingPortalApi } from '../services/globalOnboarding.runtime.api';
import { resolveStageIcon } from '../candidate-portal/components/StageHeader';
import {
  GOB_ACTIVITY_CATALOG,
  GOB_ACTIVITY_CATEGORIES,
  resolveStageActivitiesFromConfig,
  resolveStageActivityProfile,
  syncActivitiesToStructuredConfig,
} from '../constants/stageActivityRegistry';

describe('Global Onboarding module isolation & configuration', () => {
  it('registers as an independent module with isolated routes from existing onboarding', () => {
    expect(globalOnboardingModule.key).toBe('global-onboarding');
    expect(globalOnboardingModule.name).toBe('Global Onboarding');
    expect(globalOnboardingModule.basePath).toBe('/global-onboarding/configuration');

    // Existing onboarding module must remain completely untouched
    expect(onboardingModule.key).toBe('onboarding');
    expect(globalOnboardingModule.key).not.toBe(onboardingModule.key);
    expect(globalOnboardingModule.basePath).not.toBe(onboardingModule.basePath);

    for (const nav of globalOnboardingModule.navigation) {
      expect(nav.path.startsWith('/global-onboarding')).toBe(true);
    }
  });

  it('defines isolated route paths for configuration, packs, and create flows', () => {
    expect(GLOBAL_ONBOARDING_ROUTES.root).toBe('/global-onboarding');
    expect(GLOBAL_ONBOARDING_ROUTES.configuration).toBe('/global-onboarding/configuration');
    expect(GLOBAL_ONBOARDING_ROUTES.packs).toBe('/global-onboarding/packs');
    expect(GLOBAL_ONBOARDING_ROUTES.assignments).toBe('/global-onboarding/assignments');
    expect(GLOBAL_ONBOARDING_ROUTES.tracker).toBe('/global-onboarding/tracker');
    expect(GLOBAL_ONBOARDING_ROUTES.assignAssets).toBe('/global-onboarding/assign-assets');
    expect(GLOBAL_ONBOARDING_ROUTES.create).toBe('/global-onboarding/create');
    expect(
      globalOnboardingModule.navigation.some(
        (n) => n.path === GLOBAL_ONBOARDING_ROUTES.assignments,
      ),
    ).toBe(true);
    expect(
      globalOnboardingModule.navigation.some(
        (n) => n.path === GLOBAL_ONBOARDING_ROUTES.tracker,
      ),
    ).toBe(true);
    expect(
      globalOnboardingModule.navigation.some(
        (n) => n.path === GLOBAL_ONBOARDING_ROUTES.assignAssets,
      ),
    ).toBe(true);
    expect(gobAssignmentKeys.eligiblePacks(42)).toEqual([
      'global-onboarding',
      'assignments',
      'eligible-packs',
      42,
    ]);
    expect(gobAssignmentKeys.detail('a-1')).toEqual([
      'global-onboarding',
      'assignments',
      'detail',
      'a-1',
    ]);
    expect(gobAssignmentKeys.tracker({ status: 'InProgress' })).toEqual([
      'global-onboarding',
      'assignments',
      'tracker',
      { status: 'InProgress' },
    ]);
  });

  it('provides modular stage configuration tabs including Basic, Instructions, Conditions and Phase 2 slots', () => {
    const tabKeys = STAGE_CONFIG_TABS.map((t) => t.key);
    expect(tabKeys).toEqual([
      'basic',
      'instructions',
      'conditions',
      'documents',
      'forms',
      'validation',
      'dependencies',
      'approvals',
      'completion',
    ]);
    expect(STAGE_ICON_OPTIONS.length).toBeGreaterThanOrEqual(16);
    expect(STAGE_OWNER_OPTIONS).toContain('HR Admin');
    expect(STAGE_OWNER_OPTIONS).toContain('Candidate');
  });

  it('builds deterministic country-scoped and pack-management query keys', () => {
    expect(globalOnboardingKeys.byCountry('in')).toEqual([
      'global-onboarding',
      'country-config',
      'IN',
    ]);
    expect(globalOnboardingKeys.byCountry('ae')).toEqual([
      'global-onboarding',
      'country-config',
      'AE',
    ]);
    expect(globalOnboardingKeys.facets()).toEqual(['global-onboarding', 'facets']);
    expect(globalOnboardingKeys.templates()).toEqual(['global-onboarding', 'templates']);
    expect(globalOnboardingKeys.versions('abc')).toEqual(['global-onboarding', 'versions', 'abc']);
    expect(globalOnboardingKeys.audit('abc')).toEqual(['global-onboarding', 'audit', 'abc']);
    expect(globalOnboardingKeys.stageConfig('cfg-1', 'stg-1')).toEqual([
      'global-onboarding',
      'stage-config',
      'cfg-1',
      'stg-1',
    ]);
  });

  it('creates a valid Phase 2 structured stage configuration with default sections and catalogs', () => {
    const empty = createEmptyStructuredConfig();
    expect(empty.schemaVersion).toBe(1);
    expect(empty.basic.requireHrReview).toBe(true);
    expect(empty.basic.allowMultipleUploads).toBe(false);
    expect(empty.documents).toEqual([]);
    expect(empty.formFields).toEqual([]);
    expect(empty.validationRules).toEqual([]);
    expect(empty.conditions.combinator).toBe('AND');
    expect(empty.dependencies.executionMode).toBe('Sequential');
    expect(empty.approvals.approvalMode).toBe('Sequential');
    expect(empty.documentRules?.defaultMaxFileSizeMb).toBe(5);
    expect(empty.completionCriteria?.mode).toBe('AllRequired');
    expect(STAGE_TYPE_OPTIONS).toContain('Document Collection');
    expect(FORM_FIELD_TYPES.length).toBeGreaterThanOrEqual(15);
    expect(CONDITION_OPERATORS.length).toBeGreaterThanOrEqual(9);
  });

  it('registers all 10 reusable optional capabilities and isolates the Global Onboarding Candidate Portal route', () => {
    const capKeys = GOB_CAPABILITY_REGISTRY.map((c) => c.key);
    expect(capKeys).toEqual([
      'policies',
      'videos',
      'quiz',
      'acknowledgement',
      'eSign',
      'photo',
      'verification',
      'tasks',
      'integration',
      'customActivity',
    ]);
    expect(globalOnboardingPortalRoutes).toHaveLength(1);
    expect(globalOnboardingPortalRoutes[0].path).toBe('global-onboarding/portal/:token');
    expect(globalOnboardingPortalRoutes[0].path).not.toContain('onboard/:token');
  });

  it('exposes Phase 2 dynamic portal runtime APIs and dynamic stage icon resolution', () => {
    expect(typeof globalOnboardingPortalApi.getSession).toBe('function');
    expect(typeof globalOnboardingPortalApi.validateStage).toBe('function');
    expect(typeof globalOnboardingPortalApi.downloadDocument).toBe('function');
    expect(typeof globalOnboardingPortalApi.deleteDocument).toBe('function');
    expect(typeof globalOnboardingPortalApi.finalSubmit).toBe('function');

    const photoUrl = globalOnboardingPortalApi.getPhotoDownloadUrl('tok_123', 'stg-1');
    expect(photoUrl).toContain('/v1/global-onboarding/portal/tok_123/stages/stg-1/photo/download');

    expect(resolveStageIcon('user', 'Form')).toBeDefined();
    expect(resolveStageIcon('doc', 'Document Collection')).toBeDefined();
    expect(resolveStageIcon('custom-unknown', 'Custom')).toBeDefined();
  });

  it('maps stages to contextual core/optional activities, preserves legacy capabilities, and synchronizes custom Induction order', () => {
    expect(GOB_ACTIVITY_CATEGORIES).toHaveLength(6);
    expect(GOB_ACTIVITY_CATALOG.length).toBeGreaterThanOrEqual(13);

    // Candidate Registration -> FORM core, PHOTO/DOCUMENT optional, FINAL_REVIEW incompatible
    const regProfile = resolveStageActivityProfile('CANDIDATE_REGISTRATION', 'Form', true);
    expect(regProfile.coreActivities).toEqual(['FORM']);
    expect(regProfile.optionalActivities).toContain('PHOTO');
    expect(regProfile.incompatibleReasons.FINAL_REVIEW).toBeDefined();

    // Induction -> composite sequence POLICY -> VIDEO -> QUIZ
    const indProfile = resolveStageActivityProfile('INDUCTION', 'Training', true);
    expect(indProfile.isCompositeSequence).toBe(true);
    expect(indProfile.coreActivities).toEqual(['POLICY', 'VIDEO', 'QUIZ']);

    // Education & Employment -> FORM + DOCUMENT core
    expect(resolveStageActivityProfile('EDUCATION', 'Form', true).coreActivities).toEqual([
      'FORM',
      'DOCUMENT',
    ]);
    expect(resolveStageActivityProfile('EMPLOYMENT', 'Form', true).coreActivities).toEqual([
      'FORM',
      'DOCUMENT',
    ]);

    // Compatibility adapter derives default Policy -> Video -> Quiz and syncs reordered sequence cleanly
    const cfg = createEmptyStructuredConfig();
    const resolved = resolveStageActivitiesFromConfig('INDUCTION', 'Training', cfg, true);
    expect(resolved.map((a) => a.activityType)).toEqual(['POLICY', 'VIDEO', 'QUIZ']);

    // Reorder Video before Policy and disable Video -> Quiz no longer requires Video
    const reordered = [
      { ...resolved[1], enabled: false, sortOrder: 1, dependsOnActivityCodes: null },
      { ...resolved[0], enabled: true, sortOrder: 2, dependsOnActivityCodes: null },
      { ...resolved[2], enabled: true, sortOrder: 3, dependsOnActivityCodes: ['POLICY', 'VIDEO'] },
    ];
    const synced = syncActivitiesToStructuredConfig(cfg, reordered);
    expect(synced.activities?.map((a) => a.activityType)).toEqual(['VIDEO', 'POLICY', 'QUIZ']);
    expect(synced.capabilities?.videos?.enabled).toBe(false);
    expect(synced.capabilities?.quiz?.requirePoliciesFirst).toBe(true);
    expect(synced.capabilities?.quiz?.requireVideosFirst).toBe(false);
  });

  it('resolves exact contextual activity profiles across all India (17) and UAE (18) starter stages with zero spurious Needs Setup', () => {
    expect(resolveStageActivityProfile('OFFER_ROLLOUT', 'Document Upload', true).coreActivities).toEqual([
      'DOCUMENT',
      'TASK',
    ]);
    expect(resolveStageActivityProfile('OFFER_ACCEPTANCE', 'Approval', true).coreActivities).toEqual([
      'ESIGN',
      'ACKNOWLEDGEMENT',
    ]);
    expect(resolveStageActivityProfile('IDENTITY_DOCUMENTS', 'Document Upload', true).coreActivities).toEqual([
      'FORM',
      'DOCUMENT',
    ]);
    expect(resolveStageActivityProfile('PHOTO_CAPTURE', 'Photo Capture', true).coreActivities).toEqual([
      'PHOTO',
    ]);
    expect(resolveStageActivityProfile('ESIGN', 'eSign', true).coreActivities).toEqual([
      'ESIGN',
    ]);
    expect(resolveStageActivityProfile('CREDIT_CHECK_CIBIL', 'Verification / Check', false).coreActivities).toEqual([
      'VERIFICATION_CONSENT',
      'TASK',
    ]);
    expect(resolveStageActivityProfile('AECB_OPTIONAL', 'Verification / Check', false).coreActivities).toEqual([
      'VERIFICATION_CONSENT',
      'TASK',
    ]);
    expect(resolveStageActivityProfile('PCC_CONDITIONAL', 'Document Upload', true).coreActivities).toEqual([
      'DOCUMENT',
      'VERIFICATION_CONSENT',
    ]);
    expect(resolveStageActivityProfile('EMPLOYEE_ID', 'Integration', false).coreActivities).toEqual([
      'TASK',
      'INTEGRATION',
    ]);
    expect(resolveStageActivityProfile('PAYROLL_SETUP', 'Payroll Setup', false).coreActivities).toEqual([
      'FORM',
      'TASK',
    ]);
    expect(resolveStageActivityProfile('PROTECTION', 'Compliance', false).coreActivities).toEqual([
      'TASK',
    ]);
    expect(resolveStageActivityProfile('FINAL_CHECKLIST', 'Final Checklist', true).coreActivities).toEqual([
      'FINAL_REVIEW',
      'ACKNOWLEDGEMENT',
    ]);
  });

  it('renders mapped existing data directly in the unified Right Stage Configuration Drawer without 10 tabs', () => {
    const empty = createEmptyStructuredConfig();

    expect(resolveVisibleMappedSections('CANDIDATE_REGISTRATION', 'Form', empty)).toEqual({
      showForms: true,
      showDocuments: false,
      showActivities: false,
    });
    expect(resolveVisibleMappedSections('IDENTITY_DOCUMENTS', 'Document Upload', empty)).toEqual({
      showForms: true,
      showDocuments: true,
      showActivities: false,
    });
    expect(resolveVisibleMappedSections('PHOTO_CAPTURE', 'Photo Capture', empty)).toEqual({
      showForms: false,
      showDocuments: false,
      showActivities: true,
    });
    expect(resolveVisibleMappedSections('ESIGN', 'eSign', empty)).toEqual({
      showForms: false,
      showDocuments: false,
      showActivities: true,
    });
    expect(resolveVisibleMappedSections('EDUCATION', 'Education', empty)).toEqual({
      showForms: true,
      showDocuments: true,
      showActivities: false,
    });
    expect(resolveVisibleMappedSections('EMPLOYMENT', 'Employment', empty)).toEqual({
      showForms: true,
      showDocuments: true,
      showActivities: false,
    });
    expect(resolveVisibleMappedSections('INDUCTION', 'Induction', empty)).toEqual({
      showForms: true,
      showDocuments: false,
      showActivities: true,
    });
    expect(resolveVisibleMappedSections('OFFER_ACCEPTANCE', 'Approval', empty)).toEqual({
      showForms: false,
      showDocuments: false,
      showActivities: true,
    });
    expect(resolveVisibleMappedSections('FINAL_CHECKLIST', 'Final Checklist', empty)).toEqual({
      showForms: false,
      showDocuments: false,
      showActivities: true,
    });
  });
});
