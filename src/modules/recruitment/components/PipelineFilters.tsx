import { FilterSelect } from '@/components/common/FilterSelect';
import type { Option } from '@/types/common/common.types';

import {
  CANDIDATE_SOURCE_OPTIONS,
  PIPELINE_STAGE_META,
  PIPELINE_STAGES,
} from '../constants/recruitment.constants';

export interface PipelineFilterValues {
  stage?: string;
  jobId?: string;
  departmentId?: string;
  hiringManagerId?: string;
  source?: string;
  appliedMonth?: string;
}

export interface PipelineFilterOptions {
  jobs: Option[];
  departments: Option[];
  hiringManagers: Option[];
  appliedMonths: Option[];
}

const STAGE_OPTIONS: Option[] = PIPELINE_STAGES.map((stage) => ({
  value: stage,
  label: PIPELINE_STAGE_META[stage].label,
}));

interface PipelineFiltersProps {
  values: PipelineFilterValues;
  options: PipelineFilterOptions;
  /** Called once per cleared filter on reset, so apply it as an update of the latest values. */
  onChange: (key: keyof PipelineFilterValues, value: string | undefined) => void;
}

/** Candidate filters shared by the board and the list. */
export function PipelineFilters({ values, options, onChange }: PipelineFiltersProps) {
  const set = (key: keyof PipelineFilterValues) => (value: string | undefined) =>
    onChange(key, value);

  return (
    <>
      <FilterSelect
        label="Stages"
        value={values.stage}
        options={STAGE_OPTIONS}
        onChange={set('stage')}
      />
      <FilterSelect label="Jobs" value={values.jobId} options={options.jobs} onChange={set('jobId')} />
      <FilterSelect
        label="Departments"
        value={values.departmentId}
        options={options.departments}
        onChange={set('departmentId')}
      />
      <FilterSelect
        label="Hiring managers"
        value={values.hiringManagerId}
        options={options.hiringManagers}
        onChange={set('hiringManagerId')}
      />
      <FilterSelect
        label="Sources"
        value={values.source}
        options={CANDIDATE_SOURCE_OPTIONS}
        onChange={set('source')}
      />
      <FilterSelect
        label="Applied months"
        value={values.appliedMonth}
        options={options.appliedMonths}
        onChange={set('appliedMonth')}
      />
    </>
  );
}
