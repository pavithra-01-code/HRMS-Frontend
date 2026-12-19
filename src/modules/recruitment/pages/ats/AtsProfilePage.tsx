import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { useState } from 'react';

import { PageShell } from '@/components/common/PageShell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { atsApi } from '@/services/hrms/ats';
import { notify } from '@/services/notification/toast.service';

import { ATS_BASE, toneFor } from './AtsShell';

const TABS = ['Overview', 'Applications', 'Experience & Skills', 'Documents', 'Interviews', 'Offers', 'Activity'] as const;

export default function AtsProfilePage() {
  const { applicationId = '' } = useParams();
  const client = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');
  const profile = useQuery({ queryKey: ['ats', 'profile', applicationId], queryFn: () => atsApi.profile(applicationId), enabled: !!applicationId });
  const lookups = useQuery({ queryKey: ['ats', 'lookups'], queryFn: atsApi.lookups });
  const move = useMutation({
    mutationFn: (stage: string) => atsApi.move(applicationId, stage),
    onSuccess: async () => {
      notify.success('Stage updated');
      await client.invalidateQueries({ queryKey: ['ats'] });
    },
    onError: (error: Error) => notify.error(error.message),
  });
  const upload = useMutation({
    mutationFn: (file: File) => atsApi.uploadResume(profile.data!.candidateId, file),
    onSuccess: async () => {
      notify.success('Resume uploaded');
      await client.invalidateQueries({ queryKey: ['ats', 'profile', applicationId] });
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const data = profile.data;
  if (profile.isLoading || !data) return <p className="text-sm text-muted-foreground">Loading candidate…</p>;
  const stages = lookups.data?.stages ?? [];
  const next = stages[stages.indexOf(data.stage) + 1];
  return (
    <PageShell
      title={data.name}
      description={`${data.title} · ${data.jobCode ?? ''}`}
      lead={<Link className="text-sm text-primary" to={`${ATS_BASE}/applicants`}>Back to applicants</Link>}
      actions={
        <div className="flex gap-2">
          {next && <Button variant="outline" onClick={() => move.mutate(next)}>Move Stage</Button>}
          <Button variant="outline" asChild><Link to={`${ATS_BASE}/interviews`}>Schedule Interview</Link></Button>
          <Button asChild><Link to={`${ATS_BASE}/offers`}>Create Offer</Link></Button>
        </div>
      }
    >
      <div className="flex flex-wrap gap-2 border-b">
        {TABS.map((item) => (
          <button key={item} className={`px-3 py-2 text-sm ${tab === item ? 'border-b-2 border-primary text-primary' : ''}`} onClick={() => setTab(item)}>{item}</button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="grid gap-4 text-sm md:grid-cols-2">
          <section className="space-y-1 rounded-xl border p-4">
            <h2 className="font-semibold">Candidate</h2>
            <p>{data.email}</p>
            <p>{data.phone}</p>
            <p>{data.gender || '—'}</p>
            <p>{data.location}</p>
            <p>{data.experienceYears} years</p>
            <p>Source: {data.source}</p>
            {data.referringEmployeeCode && <p>Referred by: {data.referringEmployeeCode} {data.referringEmployeeName ? `· ${data.referringEmployeeName}` : ''}</p>}
            <p>Skills: {data.skills || '—'}</p>
            <p>Current company: {data.currentCompany || '—'}</p>
            <p>Current designation: {data.currentDesignation || '—'}</p>
            <p>Current CTC: {data.currentCtc ?? '—'}</p>
            <p>Expected CTC: {data.expectedCtc ?? '—'}</p>
            <StatusBadge label={data.stage} tone={toneFor(data.stage)} />
            <p>{data.hasResume ? 'Resume on file' : 'Resume not uploaded — required before leaving screening.'}</p>
            {!data.hasResume && (
              <label className="inline-flex cursor-pointer items-center rounded-md border px-3 py-2 text-sm">
                Upload resume
                <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) upload.mutate(file);
                  event.target.value = '';
                }} />
              </label>
            )}
          </section>
          <section className="rounded-xl border p-4">
            <h2 className="mb-2 font-semibold">Timeline</h2>
            <ol className="space-y-2">
              {data.timeline.map((row, index) => <li key={index}>{row.toStage} · {new Date(row.at).toLocaleString()} {row.reason ? `· ${row.reason}` : ''}</li>)}
            </ol>
          </section>
        </div>
      )}

      {tab === 'Applications' && (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>{['Job ID', 'Designation', 'Source', 'Applied', 'Stage', 'Actions'].map((head) => <th key={head} className="whitespace-nowrap px-3 py-2">{head}</th>)}</tr>
            </thead>
            <tbody>
              {(data.applications ?? []).map((row) => (
                <tr key={row.applicationId} className="border-t">
                  <td className="whitespace-nowrap px-3 py-2">{row.jobCode}</td>
                  <td className="px-3 py-2">{row.title}</td>
                  <td className="px-3 py-2">{row.source}</td>
                  <td className="px-3 py-2">{new Date(row.appliedOn).toLocaleDateString()}</td>
                  <td className="px-3 py-2"><StatusBadge label={row.stage} tone={toneFor(row.stage)} /></td>
                  <td className="px-3 py-2">
                    <Button size="sm" variant="ghost" asChild>
                      <Link to={`${ATS_BASE}/applicants/${row.applicationId}`}>Open</Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Experience & Skills' && (
        <div className="grid gap-3 rounded-xl border p-4 text-sm md:grid-cols-2">
          <p>Relevant experience: {data.relevantExperienceYears ?? '—'}</p>
          <p>Notice period: {data.noticePeriodDays ?? '—'} days</p>
          <p>Highest qualification: {data.highestQualification || '—'}</p>
          <p>Specialization: {data.specialization || '—'}</p>
          <p>University: {data.university || '—'}</p>
          <p>Graduation year: {data.graduationYear ?? '—'}</p>
          <p>Primary skills: {data.skills || '—'}</p>
          <p>Secondary skills: {data.secondarySkills || '—'}</p>
          <p>Technical skills: {data.technicalSkills || '—'}</p>
          <p>Certifications: {data.certifications || '—'}</p>
          <p className="md:col-span-2">Previous employment: {data.previousEmployment || '—'}</p>
          <p className="md:col-span-2">Remarks: {data.remarks || '—'}</p>
        </div>
      )}

      {tab === 'Documents' && (
        <ul className="space-y-2 text-sm">
          {data.documents.map((row) => <li key={row.id}>{row.documentType} · {row.name || '—'} · {row.status}</li>)}
          {data.documents.length === 0 && <li className="text-muted-foreground">No documents uploaded.</li>}
        </ul>
      )}
      {tab === 'Interviews' && (
        <ul className="space-y-2 text-sm">
          {data.interviews.map((row) => <li key={row.id}>{row.stage} · {new Date(row.when).toLocaleString()} · {row.status}</li>)}
          {data.interviews.length === 0 && <li className="text-muted-foreground">No interviews for this application.</li>}
        </ul>
      )}
      {tab === 'Offers' && (
        <p className="text-sm">{data.offer ? `${data.offer.status} · ${data.offer.ctc}` : 'No offer for this application.'}</p>
      )}
      {tab === 'Activity' && (
        <ul className="space-y-2 text-sm">
          {data.timeline.map((row, index) => <li key={index}>{row.fromStage ?? '—'} → {row.toStage} · {new Date(row.at).toLocaleString()}</li>)}
        </ul>
      )}
    </PageShell>
  );
}
