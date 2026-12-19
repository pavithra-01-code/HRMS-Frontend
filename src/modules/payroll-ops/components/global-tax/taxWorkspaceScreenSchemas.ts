export type FieldKind = 'text' | 'number' | 'select' | 'textarea' | 'toggle' | 'component';

export type ScreenField = {
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  options?: { value: string; label: string }[];
  hint?: string;
  section?: string;
};

const countries = [
  { value: 'IND', label: 'India' },
  { value: 'USA', label: 'United States' },
  { value: 'MUS', label: 'Mauritius' },
  { value: 'ARE', label: 'UAE' },
];

export const SCREEN_FIELDS: Record<string, ScreenField[]> = {
  CountryRules: [
    { key: 'jurisdiction', label: 'Jurisdiction', kind: 'select', required: true, section: 'Identity', options: [
      { value: 'National', label: 'National' }, { value: 'Federal', label: 'Federal' },
      { value: 'State', label: 'State / Provincial' }, { value: 'Regional', label: 'Regional' },
    ]},
    { key: 'taxAuthority', label: 'Tax authority', kind: 'text', required: true, section: 'Identity' },
    { key: 'currencyCode', label: 'Currency code', kind: 'text', required: true, section: 'Identity' },
    { key: 'fiscalYearType', label: 'Tax year type', kind: 'select', required: true, section: 'Tax year', options: [
      { value: 'FY', label: 'Financial Year (FY)' }, { value: 'CY', label: 'Calendar Year (CY)' },
    ]},
    { key: 'officialReference', label: 'Official government reference', kind: 'text', section: 'Reference' },
    { key: 'description', label: 'Description', kind: 'textarea', section: 'Reference' },
  ],
  TaxTemplates: [
    { key: 'templateType', label: 'Template type', kind: 'select', required: true, section: 'Basic', options: [
      { value: 'SystemTemplate', label: 'AETRAM System Template' },
      { value: 'CompanyTemplate', label: 'Company Template' },
    ]},
    { key: 'jurisdiction', label: 'Jurisdiction', kind: 'text', required: true, section: 'Basic' },
    { key: 'calculationStrategy', label: 'Calculation strategy (metadata)', kind: 'select', section: 'Scope', options: [
      { value: 'AnnualizedProgressive', label: 'Annualized progressive' },
      { value: 'CumulativeYtd', label: 'Cumulative / YTD' },
      { value: 'PayPeriodTable', label: 'Pay-period table' },
      { value: 'Percentage', label: 'Percentage' },
      { value: 'FixedAmount', label: 'Fixed amount' },
      { value: 'ZeroPit', label: 'Zero personal income tax' },
    ]},
    { key: 'supportedFrequencies', label: 'Supported payroll frequencies', kind: 'text', section: 'Scope', hint: 'e.g. Monthly, Biweekly' },
    { key: 'description', label: 'Description', kind: 'textarea', section: 'Basic' },
  ],
  GovernmentUpdates: [
    { key: 'updateType', label: 'Update Type', kind: 'select', required: true, section: 'Update Details', options: [
      { value: 'TaxRateChange', label: 'Tax Rate Change' },
      { value: 'SlabRevision', label: 'Slab Revision' },
      { value: 'WithholdingTable', label: 'Withholding Table Update' },
      { value: 'ThresholdChange', label: 'Threshold Change' },
      { value: 'ReliefChange', label: 'Relief Change' },
      { value: 'Compliance', label: 'Compliance / Filing' },
      { value: 'Other', label: 'Other' },
    ]},
    { key: 'notificationNumber', label: 'Notification / Reference No.', kind: 'text', required: true, section: 'Update Details' },
    { key: 'issuedDate', label: 'Issued Date', kind: 'text', section: 'Update Details', hint: 'YYYY-MM-DD' },
    { key: 'description', label: 'Description', kind: 'textarea', section: 'Update Details' },
    { key: 'attachmentName', label: 'Attachment file name', kind: 'text', section: 'Update Details', hint: 'Metadata only — file upload API not wired' },
    { key: 'sourceUrl', label: 'Source URL', kind: 'text', section: 'Update Details' },
    { key: 'impactLevel', label: 'Impact Level', kind: 'select', required: true, section: 'Impact & Action', options: [
      { value: 'Low', label: 'Low' }, { value: 'Medium', label: 'Medium' }, { value: 'High', label: 'High' },
    ]},
    { key: 'proposedChange', label: 'Proposed Change / Action', kind: 'textarea', section: 'Impact & Action' },
  ],
  TaxMapping: [
    { key: 'payrollComponentCode', label: 'Payroll component', kind: 'component', required: true, section: 'Mapping' },
    { key: 'componentType', label: 'Component type', kind: 'select', required: true, section: 'Mapping', options: [
      { value: 'Earning', label: 'Earning' }, { value: 'Deduction', label: 'Deduction' },
      { value: 'Perquisite', label: 'Perquisite' }, { value: 'Other', label: 'Other' },
    ]},
    { key: 'taxCategory', label: 'Standard tax category', kind: 'text', required: true, section: 'Mapping' },
    { key: 'taxTreatment', label: 'Tax treatment', kind: 'select', required: true, section: 'Treatment', options: [
      { value: 'FullyTaxable', label: 'Fully taxable' },
      { value: 'PartiallyTaxable', label: 'Partially taxable' },
      { value: 'Exempt', label: 'Exempt' },
      { value: 'ExemptUpToLimit', label: 'Exempt up to limit' },
      { value: 'Deductible', label: 'Deductible' },
      { value: 'Excluded', label: 'Excluded' },
    ]},
    { key: 'calculationBase', label: 'Calculation base', kind: 'text', section: 'Treatment' },
    { key: 'taxablePercent', label: 'Taxable %', kind: 'number', section: 'Overrides' },
    { key: 'exemptionLimit', label: 'Exemption limit', kind: 'number', section: 'Overrides' },
    { key: 'conditions', label: 'Country-specific conditions', kind: 'textarea', section: 'Overrides' },
  ],
  Assignments: [
    { key: 'assignmentScope', label: 'Assignment scope', kind: 'select', required: true, section: 'Coverage', options: [
      { value: 'Company', label: 'Company wide' },
      { value: 'LegalEntity', label: 'Legal entity' },
      { value: 'PayrollGroup', label: 'Payroll group' },
      { value: 'Location', label: 'Location' },
    ]},
    { key: 'legalEntityName', label: 'Legal entity', kind: 'text', section: 'Coverage' },
    { key: 'payrollGroupName', label: 'Payroll group', kind: 'text', section: 'Coverage' },
    { key: 'locationName', label: 'Location', kind: 'text', section: 'Coverage' },
    { key: 'allowMultiJurisdiction', label: 'Allow multi-jurisdiction overlap', kind: 'toggle', section: 'Coverage',
      hint: 'Only when legislation requires concurrent rules (e.g. US federal + state).' },
    { key: 'description', label: 'Notes', kind: 'textarea', section: 'Coverage' },
  ],
  CountryTaxIdentity: [
    { key: 'taxAuthority', label: 'Tax Authority', kind: 'text', required: true, section: 'Identity Details' },
    { key: 'currencyCode', label: 'Currency Code', kind: 'text', required: true, section: 'Identity Details' },
    { key: 'currencyLabel', label: 'Currency', kind: 'text', section: 'Identity Details', hint: 'e.g. INR (₹)' },
    { key: 'taxYear', label: 'Tax Year', kind: 'text', section: 'Identity Details', hint: 'e.g. FY 2026-27' },
    { key: 'fiscalYearType', label: 'Fiscal Year Type', kind: 'select', required: true, section: 'Identity Details', options: [
      { value: 'AprMar', label: 'Financial Year (Apr–Mar)' },
      { value: 'JanDec', label: 'Calendar Year (Jan–Dec)' },
      { value: 'JulJun', label: 'Jul–Jun' },
      { value: 'Other', label: 'Other' },
    ]},
    { key: 'taxSystemLabel', label: 'Tax System Label', kind: 'text', section: 'Identity Details', hint: 'Display name, e.g. Salary TDS' },
    { key: 'legislationReference', label: 'Legal Reference / Act', kind: 'text', section: 'Identity Details' },
    { key: 'description', label: 'Description', kind: 'textarea', section: 'Identity Details' },
    { key: 'jurisdictionNotes', label: 'Applicable Jurisdictions', kind: 'textarea', section: 'Additional Info' },
    { key: 'officialSource', label: 'Official Government Source', kind: 'text', section: 'Additional Info' },
  ],
  Applicability: [
    { key: 'employeeCategory', label: 'Employee Category', kind: 'text', required: true, section: 'Rule Details',
      hint: 'HR category only — not a substitute for tax residency.' },
    { key: 'employmentType', label: 'Employment Type', kind: 'select', required: true, section: 'Rule Details', options: [
      { value: 'Permanent', label: 'Permanent' }, { value: 'Contract', label: 'Contract' },
      { value: 'PartTime', label: 'Part-time' }, { value: 'Intern', label: 'Intern' },
      { value: 'Consultant', label: 'Consultant' }, { value: 'Other', label: 'Other' },
    ]},
    { key: 'salaryStructure', label: 'Salary Structure', kind: 'text', section: 'Rule Details' },
    { key: 'taxResidency', label: 'Tax Residency', kind: 'select', required: true, section: 'Conditions & Scope', options: [
      { value: 'Resident', label: 'Resident' }, { value: 'NonResident', label: 'Non-resident' },
      { value: 'ResidentButNotOrdinarily', label: 'RNOR / equivalent' }, { value: 'Any', label: 'Any' },
    ]},
    { key: 'applicabilityScope', label: 'Applicability Scope', kind: 'select', required: true, section: 'Conditions & Scope', options: [
      { value: 'CompanyWide', label: 'Company Wide' }, { value: 'LegalEntity', label: 'Legal Entity' },
      { value: 'Location', label: 'Location' }, { value: 'PayrollGroup', label: 'Payroll Group' },
    ]},
    { key: 'incomeCondition', label: 'Income Condition', kind: 'text', section: 'Conditions & Scope', hint: 'e.g. Annual Gross > ₹2,50,000' },
    { key: 'priority', label: 'Priority', kind: 'number', section: 'Conditions & Scope' },
    { key: 'description', label: 'Description', kind: 'textarea', section: 'Conditions & Scope' },
  ],
  TaxableEarnings: [
    {
      key: 'componentType',
      label: 'Component Type',
      kind: 'select',
      required: true,
      section: 'Component Details',
      options: [
        { value: 'Earning', label: 'Earning' },
        { value: 'Deduction', label: 'Deduction' },
        { value: 'Perquisite', label: 'Perquisite' },
      ],
    },
    {
      key: 'taxCategory',
      label: 'Tax Category',
      kind: 'text',
      required: true,
      section: 'Component Details',
    },
    {
      key: 'taxTreatment',
      label: 'Tax Treatment',
      kind: 'select',
      required: true,
      section: 'Component Details',
      options: [
        { value: 'FullyTaxable', label: 'Fully Taxable' },
        { value: 'PartiallyTaxable', label: 'Partially Taxable' },
        { value: 'FullyExempt', label: 'Fully Exempt' },
        { value: 'ExemptUpToThreshold', label: 'Exempt (Limit)' },
        { value: 'TaxableAboveThreshold', label: 'Taxable Above Threshold' },
        { value: 'Deductible', label: 'Deductible' },
        { value: 'Excluded', label: 'Excluded' },
      ],
    },
    {
      key: 'calculationRule',
      label: 'Calculation Rule / Details',
      kind: 'textarea',
      section: 'Component Details',
    },
    {
      key: 'exemptionType',
      label: 'Exemption Type',
      kind: 'select',
      section: 'Component Details',
      options: [
        { value: 'None', label: 'None' },
        { value: 'FixedLimit', label: 'Fixed Limit' },
        { value: 'RuleBased', label: 'Rule Based' },
      ],
    },
    {
      key: 'exemptionLimit',
      label: 'Exempt Limit',
      kind: 'text',
      section: 'Component Details',
      hint: 'e.g. ₹ 5,340 / Year',
    },
    {
      key: 'eligibilityNotes',
      label: 'Eligibility Notes',
      kind: 'textarea',
      section: 'Eligibility & Conditions',
    },
    {
      key: 'applyGovernmentRule',
      label: 'Apply as per government rule',
      kind: 'select',
      section: 'Advanced',
      options: [
        { value: 'true', label: 'Yes' },
        { value: 'false', label: 'No' },
      ],
    },
    {
      key: 'advancedNotes',
      label: 'Advanced Notes',
      kind: 'textarea',
      section: 'Advanced',
    },
  ],
  CalculationMethod: [
    { key: 'methodType', label: 'Method type', kind: 'select', required: true, section: 'Method', options: [
      { value: 'AnnualizedProgressive', label: 'Annualized progressive' },
      { value: 'CumulativeYtd', label: 'Cumulative / YTD' },
      { value: 'PayPeriodTable', label: 'Pay-period government table' },
      { value: 'Percentage', label: 'Percentage of base' },
      { value: 'FixedAmount', label: 'Fixed amount' },
      { value: 'SlabBased', label: 'Slab based' },
      { value: 'ZeroPit', label: 'Zero PIT' },
    ], hint: 'Metadata only — algorithms not executed in Phase C.' },
    { key: 'calculationBase', label: 'Calculation base', kind: 'text', required: true, section: 'Method' },
    { key: 'roundingMethod', label: 'Rounding method', kind: 'select', section: 'Parameters', options: [
      { value: 'Nearest', label: 'Nearest' }, { value: 'Up', label: 'Up' }, { value: 'Down', label: 'Down' }, { value: 'None', label: 'None' },
    ]},
    { key: 'decimalPrecision', label: 'Decimal precision', kind: 'number', section: 'Parameters' },
    { key: 'description', label: 'Description', kind: 'textarea', section: 'Method' },
  ],
  TaxBandsRates: [
    { key: 'bandType', label: 'Band type', kind: 'select', required: true, section: 'Band', options: [
      { value: 'IncomeTax', label: 'Income tax' }, { value: 'Surcharge', label: 'Surcharge' },
      { value: 'Cess', label: 'Cess / additional' }, { value: 'PayPeriodTable', label: 'Pay-period table' },
    ]},
    { key: 'bandNumber', label: 'Band number', kind: 'number', section: 'Band' },
    { key: 'taxYear', label: 'Tax year', kind: 'text', required: true, section: 'Band', hint: 'e.g. FY 2026-27 (TEST ONLY rates)' },
    { key: 'fromAmount', label: 'From amount', kind: 'number', required: true, section: 'Range' },
    { key: 'toAmount', label: 'To amount', kind: 'number', section: 'Range', hint: 'Leave blank for open-ended' },
    { key: 'ratePercent', label: 'Rate %', kind: 'number', required: true, section: 'Range' },
    { key: 'rateType', label: 'Rate type', kind: 'select', section: 'Range', options: [
      { value: 'Marginal', label: 'Marginal' }, { value: 'Flat', label: 'Flat' },
    ]},
    { key: 'currencyCode', label: 'Currency', kind: 'text', section: 'Range' },
  ],
  ReliefsDeclaration: [
    { key: 'reliefType', label: 'Relief type', kind: 'select', required: true, section: 'Relief', options: [
      { value: 'AllowanceRelief', label: 'Allowance relief' },
      { value: 'Exemption', label: 'Exemption' },
      { value: 'Deduction', label: 'Deduction' },
      { value: 'Rebate', label: 'Rebate' },
    ]},
    { key: 'category', label: 'Category', kind: 'text', section: 'Relief' },
    { key: 'annualLimit', label: 'Annual limit', kind: 'number', section: 'Limits' },
    { key: 'declarationRequired', label: 'Declaration required', kind: 'select', required: true, section: 'Declaration', options: [
      { value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' },
    ]},
    { key: 'declarationFrequency', label: 'Declaration frequency', kind: 'select', section: 'Declaration', options: [
      { value: 'Annual', label: 'Annual' }, { value: 'Monthly', label: 'Monthly' }, { value: 'Once', label: 'Once' },
    ]},
    { key: 'proofDocuments', label: 'Proof documents', kind: 'text', section: 'Declaration' },
    { key: 'description', label: 'Conditions / notes', kind: 'textarea', section: 'Conditions' },
  ],
  PayrollFrequency: [
    { key: 'frequencyType', label: 'Payroll frequency', kind: 'select', required: true, section: 'Frequency', options: [
      { value: 'Monthly', label: 'Monthly' }, { value: 'Biweekly', label: 'Biweekly' },
      { value: 'Weekly', label: 'Weekly' }, { value: 'SemiMonthly', label: 'Semi-monthly' },
      { value: 'Quarterly', label: 'Quarterly' }, { value: 'Annual', label: 'Annual' },
    ]},
    { key: 'payCycle', label: 'Pay cycle', kind: 'text', section: 'Frequency' },
    { key: 'payDateRule', label: 'Pay date rule', kind: 'text', section: 'Frequency' },
    { key: 'taxPeriod', label: 'Tax withholding period', kind: 'text', required: true, section: 'Tax settings' },
    { key: 'taxCalculationBasis', label: 'Tax calculation basis', kind: 'select', required: true, section: 'Tax settings', options: [
      { value: 'Periodic', label: 'Periodic' }, { value: 'Annualized', label: 'Annualized' },
      { value: 'CumulativeYtd', label: 'Cumulative YTD' },
    ], hint: 'Separate from payroll payment frequency.' },
    { key: 'prorationEnabled', label: 'Proration enabled', kind: 'toggle', section: 'Tax settings' },
    { key: 'includeInYtd', label: 'Include in YTD', kind: 'toggle', section: 'Tax settings' },
  ],
  ComplianceReporting: [
    { key: 'complianceType', label: 'Compliance type', kind: 'select', required: true, section: 'Compliance', options: [
      { value: 'Statutory', label: 'Statutory' }, { value: 'Filing', label: 'Filing' },
      { value: 'Report', label: 'Report' }, { value: 'Certificate', label: 'Certificate' },
    ]},
    { key: 'authority', label: 'Authority', kind: 'text', required: true, section: 'Compliance' },
    { key: 'regulationReference', label: 'Regulation / section', kind: 'text', section: 'Compliance' },
    { key: 'filingFrequency', label: 'Filing frequency', kind: 'select', required: true, section: 'Filing', options: [
      { value: 'Monthly', label: 'Monthly' }, { value: 'Quarterly', label: 'Quarterly' },
      { value: 'Annual', label: 'Annual' }, { value: 'AdHoc', label: 'Ad hoc' },
    ]},
    { key: 'dueDateRule', label: 'Due date rule', kind: 'text', section: 'Filing' },
    { key: 'returnForm', label: 'Return / form', kind: 'text', section: 'Filing' },
    { key: 'reportFormat', label: 'Report format', kind: 'text', section: 'Filing' },
    { key: 'description', label: 'Notes', kind: 'textarea', section: 'Filing' },
  ],
};

export { countries };

export function defaultPayload(screenKey: string): Record<string, unknown> {
  const fields = SCREEN_FIELDS[screenKey] ?? [{ key: 'description', label: 'Description', kind: 'textarea' as const }];
  const payload: Record<string, unknown> = {};
  for (const f of fields) {
    if (f.kind === 'toggle') payload[f.key] = false;
    else if (f.kind === 'number') payload[f.key] = null;
    else payload[f.key] = '';
  }
  return payload;
}
