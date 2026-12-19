import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, HelpCircle, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'react-router';

import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import {
  emptyForm,
  referralApplicationApi,
  type ReferralApplicationForm,
  type ReferralQuestion,
} from '../api/referralApplication.api';
import {
  ApplicationProgressCard,
  ApplicationProgressStepper,
} from '../components/ApplicationProgressStepper';
import { CreateAccountCard } from '../components/CreateAccountStep';
import {
  JobDetailsCard,
  JobSummaryBanner,
  PortalBreadcrumb,
} from '../components/JobDetailsStep';
import { MyExperienceCard, type ExperienceTab } from '../components/MyExperienceStep';
import { MyInformationCard, MyInformationFields } from '../components/MyInformationStep';
import {
  ReferralHero,
  ReferralPortalChrome,
  type PortalSection,
  type SearchTarget,
} from '../components/ReferralPortalChrome';
import { ResumeUploadCard } from '../components/ResumeUploadStep';
import { ReviewSubmitCard } from '../components/ReviewSubmitStep';
import '../referral-portal.css';

function sessionKey(token: string) {
  return `hrms-referral-session:${token}`;
}

export default function ReferralApplicationPage() {
  const { token = '' } = useParams();
  const queryClient = useQueryClient();
  const [session, setSession] = useState(() => sessionStorage.getItem(sessionKey(token)) ?? '');
  const [gate, setGate] = useState<'landing' | 'job' | 'account' | 'form'>('landing');
  const [step, setStep] = useState(3);
  const [form, setForm] = useState<ReferralApplicationForm>(emptyForm());
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [signInMode, setSignInMode] = useState<boolean | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [experienceTab, setExperienceTab] = useState<ExperienceTab>('work');
  const [section, setSection] = useState<PortalSection>('application');
  const [localResumeFile, setLocalResumeFile] = useState<File | null>(null);

  const start = useQuery({
    queryKey: ['referral-application', token],
    queryFn: () => referralApplicationApi.start(token),
    enabled: Boolean(token),
    retry: false,
  });
  const signingIn = signInMode ?? Boolean(start.data?.accountExists);

  const workspace = useQuery({
    queryKey: ['referral-application-workspace', token, session],
    queryFn: async () => {
      const data = await referralApplicationApi.workspace(token, session);
      setForm(normalize(data.form));
      setStep(Math.max(3, data.step));
      return data;
    },
    enabled: Boolean(token && session),
    retry: false,
  });

  const auth = useMutation({
    mutationFn: () =>
      signingIn
        ? referralApplicationApi.signIn(token, password)
        : referralApplicationApi.createAccount(token, password, confirm),
    onSuccess: (result) => {
      sessionStorage.setItem(sessionKey(token), result.sessionToken);
      setSession(result.sessionToken);
      setForm(normalize(result.workspace.form));
      setStep(Math.max(3, result.workspace.step));
      setGate('form');
      queryClient.setQueryData(['referral-application-workspace', token, result.sessionToken], result.workspace);
    },
  });

  const save = useMutation({
    mutationFn: (next: number) => referralApplicationApi.save(token, session, next, form),
    onSuccess: (data) => {
      setForm(normalize(data.form));
      setStep(Math.max(3, data.step));
      queryClient.setQueryData(['referral-application-workspace', token, session], data);
    },
  });

  const upload = useMutation({
    mutationFn: (file: File) => referralApplicationApi.uploadResume(token, session, file),
    onSuccess: (data, file) => {
      setLocalResumeFile(file);
      setForm(normalize(data.form));
      queryClient.setQueryData(['referral-application-workspace', token, session], data);
    },
  });

  const retryExtraction = useMutation({
    mutationFn: () => referralApplicationApi.retryResumeExtraction(token, session),
    onSuccess: (data) => {
      setForm(normalize(data.form));
      queryClient.setQueryData(['referral-application-workspace', token, session], data);
    },
  });

  const removeResume = useMutation({
    mutationFn: () => referralApplicationApi.removeResume(token, session),
    onSuccess: (data) => {
      setLocalResumeFile(null);
      setForm(normalize(data.form));
      queryClient.setQueryData(['referral-application-workspace', token, session], data);
    },
  });

  const submit = useMutation({
    mutationFn: () => referralApplicationApi.submit(token, session, form),
    onSuccess: (result) => {
      sessionStorage.removeItem(sessionKey(token));
      setSubmitted(result.jobCode);
    },
  });

  const data = start.data;
  const pack = workspace.data;
  const busy =
    auth.isPending ||
    save.isPending ||
    upload.isPending ||
    retryExtraction.isPending ||
    submit.isPending;
  const error =
    gate === 'form'
      ? save.error || upload.error || retryExtraction.error || removeResume.error || submit.error
      : auth.error;

  useEffect(() => {
    if (!workspace.isError) return;
    sessionStorage.removeItem(sessionKey(token));
    setSession('');
    if (gate === 'form') setGate('account');
  }, [workspace.isError, gate, token]);

  const savedStep = pack?.step ?? 1;
  const activeStep =
    submitted || data?.state === 'Submitted'
      ? 9
      : section === 'profile' && session
        ? 4
        : gate === 'job'
          ? 1
          : gate === 'account'
            ? 2
            : gate === 'form'
              ? step
              : savedStep;
  const percent =
    submitted || data?.state === 'Submitted'
      ? 100
      : pack?.completionPercent ?? Math.round((Math.min(activeStep, 8) / 8) * 100);
  const blocked = data?.state === 'Expired' || data?.state === 'Closed';
  const finished = Boolean(submitted || data?.state === 'Submitted');

  function continueFromLanding() {
    if (!data || blocked || finished) return;
    setSection('application');
    if (session) setGate('form');
    else setGate('job');
  }

  function continueFromJobDetails() {
    if (!data || blocked || finished) return;
    setSection('application');
    if (session) setGate('form');
    else setGate('account');
  }

  function openSignIn() {
    setSignInMode(true);
    setSection('application');
    setGate('account');
  }

  function openStep(next: number) {
    if (!data || blocked || finished) return;
    setSection('application');
    if (next <= 1) {
      setGate('job');
      return;
    }
    if (!session) {
      setSignInMode(Boolean(data.accountExists));
      setGate('account');
      return;
    }
    const furthest = Math.max(3, pack?.step ?? step);
    setStep(Math.min(Math.max(3, next === 2 ? furthest : next), furthest));
    setGate('form');
  }

  function onSearchSelect(target: SearchTarget) {
    if (target.kind === 'job') {
      setSection('application');
      if (!finished && !blocked) setGate('job');
      return;
    }
    openStep(target.step);
  }

  function signOut() {
    sessionStorage.removeItem(sessionKey(token));
    setSession('');
    setPassword('');
    setConfirm('');
    setLocalResumeFile(null);
    setGate('landing');
    setSection('application');
    queryClient.removeQueries({ queryKey: ['referral-application-workspace', token] });
  }

  function onSection(next: PortalSection) {
    setSection(next);
    if (next === 'application' && !finished && !blocked) setGate('landing');
    if (next === 'profile' && !session && !finished && !blocked) {
      setSignInMode(true);
      setGate('account');
    }
  }

  const chrome = (content: ReactNode) => (
    <ReferralPortalChrome
      candidateName={data?.candidateName}
      candidateEmail={data?.candidateEmail}
      job={data}
      signedIn={Boolean(session)}
      completionPercent={percent}
      status={pack?.status ?? data?.state}
      onSection={onSection}
      onSignOut={signOut}
      onSearchSelect={onSearchSelect}
    >
      {content}
    </ReferralPortalChrome>
  );

  if (start.isLoading) {
    return chrome(
      <div className="px-5 py-8 sm:px-8 lg:px-11">
        <LoadingState label="Opening your application…" />
      </div>,
    );
  }
  if (start.isError || !data) {
    return chrome(
      <div className="px-5 py-8 sm:px-8 lg:px-11">
        <PageNotice tone="danger">{getErrorMessage(start.error)}</PageNotice>
      </div>,
    );
  }

  const successNotice = (
    <PageNotice tone="success">
      {submitted
        ? `Application submitted for ${submitted}. A recruiter can now review it in the hiring workflow.`
        : data.message || 'This application has already been submitted.'}
    </PageNotice>
  );
  const blockedNotice = blocked ? <PageNotice tone="warning">{data.message}</PageNotice> : null;
  const showHero = section === 'application' && (gate === 'landing' || finished || blocked);
  const showWizard = section === 'application' && !finished && !blocked && gate !== 'landing';

  return chrome(
    <div>
      {showHero ? (
        <ReferralHero
          job={data}
          notice={finished ? successNotice : blockedNotice}
          onContinue={finished || blocked ? undefined : continueFromLanding}
          onSignIn={finished || blocked || session ? undefined : openSignIn}
        />
      ) : null}

      <div className="space-y-6 px-5 py-6 sm:px-8 lg:px-10">
        {showHero ? <ApplicationProgressCard activeStep={activeStep} /> : null}

        {showWizard ? (
          <>
            <PortalBreadcrumb jobTitle={data.job.title} onRootClick={() => setGate('landing')} />
            <JobSummaryBanner job={data} />
            <ApplicationProgressStepper activeStep={activeStep} className="px-1 py-2" />
          </>
        ) : null}

        {error && section === 'application' ? <PageNotice tone="danger">{getErrorMessage(error)}</PageNotice> : null}

        {showWizard && gate === 'job' ? (
          <JobDetailsCard
            job={data}
            onBack={() => setGate('landing')}
            onContinue={continueFromJobDetails}
          />
        ) : null}

        {section === 'profile' ? (
          !session ? (
            <CreateAccountCard
              start={data}
              signInMode={signingIn}
              password={password}
              confirm={confirm}
              busy={busy}
              onPassword={setPassword}
              onConfirm={setConfirm}
              onToggle={() => setSignInMode(!signingIn)}
              onBack={() => {
                setSection('application');
                setGate('landing');
              }}
              onSubmit={() => auth.mutate()}
            />
          ) : pack ? (
            <ProfilePanel
              form={form}
              candidateEmail={data.candidateEmail}
              furthest={pack.step}
              busy={busy}
              onForm={setForm}
              onSave={() => save.mutate(Math.max(3, pack.step))}
              onContinue={continueFromLanding}
            />
          ) : (
            <LoadingState label="Loading your profile…" />
          )
        ) : null}

        {section === 'password' ? (
          <PasswordPanel
            email={data.candidateEmail}
            signedIn={Boolean(session)}
            onSignIn={openSignIn}
          />
        ) : null}

        {showWizard && gate === 'account' ? (
          <CreateAccountCard
            start={data}
            signInMode={signingIn}
            alreadySignedIn={Boolean(session)}
            password={password}
            confirm={confirm}
            busy={busy}
            onPassword={setPassword}
            onConfirm={setConfirm}
            onToggle={() => setSignInMode(!signingIn)}
            onBack={() => setGate('job')}
            onSubmit={() => auth.mutate()}
            onResume={() => {
              setStep(3);
              setGate('form');
            }}
          />
        ) : null}

        {showWizard && gate === 'form' && pack && step === 3 ? (
          <ResumeUploadCard
            fileName={pack.resumeFileName}
            localFile={localResumeFile}
            uploading={upload.isPending}
            extracting={retryExtraction.isPending}
            removing={removeResume.isPending}
            saving={save.isPending}
            extraction={form.extraction}
            onUpload={(file) => upload.mutate(file)}
            onRemove={() => removeResume.mutate()}
            onRetryExtraction={() => retryExtraction.mutate()}
            onBack={() => setGate('account')}
            onContinue={() => save.mutate(4)}
          />
        ) : null}

        {showWizard && gate === 'form' && pack && step === 4 ? (
          <MyInformationCard
            form={form}
            candidateEmail={data.candidateEmail}
            busy={busy}
            onForm={setForm}
            onBack={() => setStep(3)}
            onContinue={() => save.mutate(5)}
          />
        ) : null}

        {showWizard && gate === 'form' && pack && step === 5 ? (
          <MyExperienceCard
            form={form}
            tab={experienceTab}
            busy={busy}
            onTab={setExperienceTab}
            onForm={setForm}
            onBack={() => setStep(4)}
            onContinue={() => save.mutate(6)}
          />
        ) : null}

        {showWizard && gate === 'form' && pack && (step === 6 || step === 7) ? (
          <QuestionsStepCard
            step={step}
            questions={step === 6 ? pack.questions : pack.disclosures}
            form={form}
            busy={busy}
            onForm={setForm}
            onBack={() => setStep(step - 1)}
            onContinue={() => save.mutate(step + 1)}
          />
        ) : null}

        {showWizard && gate === 'form' && pack && step === 8 ? (
          <ReviewSubmitCard
            form={form}
            pack={pack}
            candidateEmail={data.candidateEmail}
            busy={busy}
            onForm={setForm}
            onEditStep={(target) => setStep(target)}
            onBack={() => setStep(7)}
            onSubmit={() => submit.mutate()}
          />
        ) : null}

        {showWizard && gate === 'form' && workspace.isLoading ? <LoadingState label="Loading your draft…" /> : null}
      </div>
    </div>,
  );
}

function Panel({ children }: { children: ReactNode }) {
  return <section className="rounded-2xl border border-[#2a3c5c] bg-[#10192b] p-4 sm:p-6">{children}</section>;
}

function ProfilePanel({
  form,
  candidateEmail,
  furthest,
  busy,
  onForm,
  onSave,
  onContinue,
}: {
  form: ReferralApplicationForm;
  candidateEmail: string;
  furthest: number;
  busy: boolean;
  onForm: (form: ReferralApplicationForm) => void;
  onSave: () => void;
  onContinue: () => void;
}) {
  if (furthest < 4) {
    return (
      <Panel>
        <h2 className="text-lg font-semibold text-white">Profile</h2>
        <p className="mt-2 text-sm text-[#a8b3c7]">
          Your information is collected in the application. Complete the earlier steps before editing this profile.
        </p>
        <Button type="button" className="mt-4" onClick={onContinue}>Continue Application</Button>
      </Panel>
    );
  }
  return (
    <Panel>
      <h2 className="text-lg font-semibold text-white">Profile</h2>
      <p className="mt-1 mb-4 text-sm text-[#a8b3c7]">These details are saved on your existing application.</p>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        <MyInformationFields form={form} candidateEmail={candidateEmail} onForm={onForm} />
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</Button>
      </form>
    </Panel>
  );
}

function PasswordPanel({
  email,
  signedIn,
  onSignIn,
}: {
  email: string;
  signedIn: boolean;
  onSignIn: () => void;
}) {
  return (
    <Panel>
      <h2 className="text-lg font-semibold text-white">Change Password</h2>
      <p className="mt-2 text-sm text-[#a8b3c7]">
        This referral account uses the password you created for {email}. The candidate application service does not provide a separate password-change action.
      </p>
      {signedIn ? (
        <p className="mt-3 text-sm text-[#d5deea]">You are signed in. Sign out, then sign in again with your existing password to continue this application.</p>
      ) : (
        <Button type="button" className="mt-4" onClick={onSignIn}>Sign in</Button>
      )}
    </Panel>
  );
}

function QuestionsStepCard({
  step,
  questions,
  form,
  busy,
  onForm,
  onBack,
  onContinue,
}: {
  step: 6 | 7;
  questions: ReferralQuestion[];
  form: ReferralApplicationForm;
  busy: boolean;
  onForm: (form: ReferralApplicationForm) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const isDisclosures = step === 7;
  const Icon = isDisclosures ? ShieldCheck : HelpCircle;

  return (
    <form
      className="overflow-hidden rounded-2xl border border-[#223047] bg-[#0d1526] shadow-[0_10px_32px_rgba(0,0,0,0.3)]"
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <div className="p-5 sm:p-7">
        <div className="flex items-center gap-2.5">
          <Icon className="size-5 shrink-0 text-[#f2c138]" aria-hidden />
          <h2 className="text-[20px] font-bold tracking-tight text-white">
            {isDisclosures ? 'Disclosures' : 'Application Questions'}
          </h2>
        </div>
        <p className="mt-1.5 text-sm text-[#a8b5ca]">
          {isDisclosures
            ? 'These questions are optional and are not shown to the person who referred you.'
            : 'Answer a few role-specific questions to help the hiring team review your application.'}
        </p>

        <div className="mt-6 space-y-5">
          {questions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#2b3c57] bg-[#0a1322]/60 px-4 py-6 text-center text-sm text-[#8b98ad]">
              No questions are configured for this step. You may continue to the next step.
            </p>
          ) : (
            questions.map((question) => (
              <fieldset
                key={question.code}
                className="space-y-2.5 rounded-xl border border-[#22324c] bg-[#0a1322]/85 p-4"
              >
                <legend className="text-sm font-medium text-white">
                  {question.prompt}
                  {question.required ? <span className="ml-1 text-[#f2c138]">*</span> : null}
                </legend>
                {question.help ? <p className="text-xs text-[#8b98ad]">{question.help}</p> : null}
                {question.type === 'text' || question.type === 'date' ? (
                  <input
                    type={question.type === 'date' ? 'date' : 'text'}
                    required={question.required}
                    className="h-11 w-full rounded-xl border border-[#2a3b56] bg-[#08101d] px-3.5 text-sm text-white placeholder:text-[#667894] transition outline-none focus:border-[#f2c138] focus:ring-2 focus:ring-[#f2c138]/20"
                    value={form.answers[question.code] ?? ''}
                    onChange={(event) =>
                      onForm({
                        ...form,
                        answers: { ...form.answers, [question.code]: event.target.value },
                      })
                    }
                  />
                ) : (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {(question.options.length > 0 ? question.options : ['Yes', 'No']).map((option) => (
                      <label
                        key={option}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#25354f] bg-[#0d1628] px-3.5 py-2 text-sm text-[#e2e8f2] transition hover:border-[#eab838]/60"
                      >
                        <input
                          type="radio"
                          className="accent-[#f2c138]"
                          name={question.code}
                          required={question.required}
                          checked={(form.answers[question.code] ?? '') === option}
                          onChange={() =>
                            onForm({
                              ...form,
                              answers: { ...form.answers, [question.code]: option },
                            })
                          }
                        />
                        {option}
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>
            ))
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#1d2a40] bg-[#0b1220]/70 px-5 py-4 sm:px-7">
        <button
          type="button"
          disabled={busy}
          onClick={onBack}
          className="inline-flex h-10 items-center justify-center rounded-xl border border-[#32435e] bg-[#11192b] px-5 text-sm font-medium text-[#e2e8f2] transition hover:bg-[#19243b] hover:text-white disabled:opacity-50"
        >
          Back
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 min-w-[175px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#f6d25a] via-[#ecc13c] to-[#dca623] px-6 text-sm font-semibold text-[#11151e] shadow-[0_4px_18px_rgba(236,193,60,0.25)] transition hover:brightness-105 active:brightness-95 disabled:opacity-50"
        >
          <span>{busy ? 'Saving…' : 'Save & Continue'}</span>
          <ArrowRight className="size-4 stroke-[2.25]" aria-hidden />
        </button>
      </div>
    </form>
  );
}

function normalize(form: ReferralApplicationForm | null | undefined): ReferralApplicationForm {
  return {
    ...emptyForm(),
    ...form,
    work: form?.work ?? [],
    education: form?.education ?? [],
    languages: form?.languages ?? [],
    skills: form?.skills ?? [],
    certifications: form?.certifications ?? [],
    answers: form?.answers ?? {},
    acceptTerms: Boolean(form?.acceptTerms),
    autoFilledFields: form?.autoFilledFields ?? [],
    extraction: form?.extraction ?? null,
  };
}
