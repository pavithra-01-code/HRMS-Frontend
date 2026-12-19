import { Briefcase, Building2, CalendarDays, Phone } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { FadeIn, FadeInItem } from '@/components/motion/FadeIn';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useEssDeleteSection,
  useEssPhotoSrc,
  useEssProfile,
  useEssProfileLookups,
  useEssSaveSection,
  useEssUpdateProfile,
  useEssUploadPhoto,
} from '@/modules/ess/hooks/useEssProfile';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { notify } from '@/services/notification/toast.service';
import type { MyProfile, UpdateProfile } from '@/services/hrms/profile';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

import { PersonalEditDialog, RecordEditDialog } from './profileDialogs';
import { displayDate, displayText, statusToneOf } from './profileFormat';
import {
  cleanRecordPayload,
  initialProfileTab,
  profileTabs,
  recordSectionByKey,
  tabForCompletion,
  type RecordSection,
} from './profileSections';
import { BankTab, HistoryTab, IdentityTab, PersonalTab, RecordTab, WorkTab } from './profileTabs';
import { ProfileHero } from './profileUi';

function blank(value?: string | null) {
  return value?.trim() ? value : null;
}

function blankDatesAndIds(value: UpdateProfile): UpdateProfile {
  return {
    ...value,
    dateOfBirth: blank(value.dateOfBirth),
    weddingAnniversary: blank(value.weddingAnniversary),
    joinDate: blank(value.joinDate),
    confirmationDate: blank(value.confirmationDate),
    probationEndDate: blank(value.probationEndDate),
    departmentId: blank(value.departmentId),
    designationId: blank(value.designationId),
    branchId: blank(value.branchId),
    shiftId: blank(value.shiftId),
    reportingManagerId: blank(value.reportingManagerId),
    secondaryManagerId: blank(value.secondaryManagerId),
    employmentType: blank(value.employmentType),
    employmentStatus: blank(value.employmentStatus),
    email: blank(value.email),
    personalEmail: blank(value.personalEmail),
  };
}

function toUpdate(profile?: MyProfile): UpdateProfile | null {
  if (!profile?.personal || !profile.professional) return null;
  const person = profile.personal;
  const job = profile.professional;
  return {
    ...person,
    departmentId: job.departmentId,
    designationId: job.designationId,
    branchId: job.branchId,
    shiftId: job.shiftId,
    location: job.location,
    reportingManagerId: job.reportingManagerId,
    secondaryManagerId: job.secondaryManagerId,
    joinDate: job.joinDate,
    confirmationDate: job.confirmationDate,
    probationEndDate: job.probationEndDate,
    employmentType: job.employmentType,
    employmentStatus: job.employmentStatus,
    isActive: job.isActive,
  };
}

function MyProfileScreen() {
  const profile = useEssProfile();
  const update = useEssUpdateProfile();
  const uploadPhoto = useEssUploadPhoto();
  const [tab, setTab] = useState(initialProfileTab);
  const [personalOpen, setPersonalOpen] = useState(false);
  const [record, setRecord] = useState<{ section: RecordSection; row: Record<string, unknown> | null } | null>(
    null,
  );

  const lookups = useEssProfileLookups(personalOpen && profile.data?.canEditHrFields === true);
  const saveRecord = useEssSaveSection(record?.section.key ?? 'dependents');
  const deleteRecord = useEssDeleteSection(record?.section.key ?? 'dependents');
  const photo = useEssPhotoSrc(profile.data?.header?.photoIsLocal, profile.data?.header?.photoUrl);

  useEffect(() => {
    function onHash() {
      setTab(initialProfileTab());
    }
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function openTab(next: string) {
    setTab(next);
    window.history.replaceState(null, '', `#${next}`);
  }

  const header = profile.data?.header;
  const personalData = profile.data?.personal;
  const professional = profile.data?.professional;
  const canEdit = Boolean(profile.data?.canEdit);
  const editValue = useMemo(() => toUpdate(profile.data), [profile.data]);
  const subtitle = [header?.designation, header?.department].filter(Boolean).join(' · ');

  return (
    <MemberScreen
      title="My Profile"
      description="Your official employee record — used for payroll, attendance and company records."
    >
      {profile.isLoading ? <LoadingState variant="page" /> : null}
      {profile.isError ? (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(profile.error)}
        </p>
      ) : null}
      {profile.data && !profile.data.isLinked ? (
        <p className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          This login is not linked to an employee profile. Ask HR to connect your account.
        </p>
      ) : null}

      {header ? (
        <FadeIn stagger className="space-y-4 font-sans tracking-normal">
          <FadeInItem>
            <ProfileHero
              name={header.fullName}
              photo={photo || personalData?.photoUrl || undefined}
              status={displayText(header.employmentStatus) || header.employmentStatus}
              statusTone={statusToneOf(header.employmentStatus)}
              subtitle={subtitle}
              chips={[header.employeeCode, header.location, displayText(header.employmentType)].filter(
                (value): value is string => Boolean(value),
              )}
              completion={profile.data?.completionPercent ?? 0}
              sections={profile.data?.completion ?? []}
              canEditPhoto={canEdit}
              uploading={uploadPhoto.isPending}
              onChangePhoto={(file) => uploadPhoto.mutate(file)}
              onOpenSection={(key) => openTab(tabForCompletion(key))}
              facts={[
                {
                  label: 'Department',
                  value: header.department || professional?.departmentName,
                  icon: Building2,
                },
                { label: 'Joined', value: displayDate(header.joinDate), icon: CalendarDays },
                { label: 'Manager', value: professional?.reportingManagerName, icon: Briefcase },
                { label: 'Contact', value: personalData?.phone || personalData?.email, icon: Phone },
              ]}
            />
          </FadeInItem>

          <FadeInItem>
            <Tabs value={tab} onValueChange={openTab} className="gap-4">
              <TabsList className="h-auto max-w-full flex-nowrap justify-start overflow-x-auto">
                {profileTabs.map((item) => {
                  const Icon = item.icon;
                  return (
                    <TabsTrigger key={item.id} value={item.id} className="shrink-0 text-xs sm:text-sm">
                      <Icon className="size-3.5" aria-hidden />
                      {item.label}
                    </TabsTrigger>
                  );
                })}
              </TabsList>

              <TabsContent value="personal" className="mt-0">
                {profile.data ? (
                  <PersonalTab profile={profile.data} canEdit={canEdit} onEdit={() => setPersonalOpen(true)} />
                ) : null}
              </TabsContent>
              <TabsContent value="professional" className="mt-0">
                {profile.data ? <WorkTab profile={profile.data} /> : null}
              </TabsContent>
              <TabsContent value="identity" className="mt-0">
                <IdentityTab active={tab === 'identity'} />
              </TabsContent>
              <TabsContent value="bank" className="mt-0">
                <BankTab active={tab === 'bank'} />
              </TabsContent>
              <TabsContent value="history" className="mt-0">
                <HistoryTab active={tab === 'history'} />
              </TabsContent>
              {profileTabs
                .filter((item) => item.record)
                .map((item) => {
                  const section = recordSectionByKey[item.id];
                  if (!section) return null;
                  return (
                    <TabsContent key={item.id} value={item.id} className="mt-0">
                      <RecordTab
                        section={section}
                        canEdit={canEdit}
                        active={tab === item.id}
                        onAdd={() => setRecord({ section, row: null })}
                        onEdit={(row) => setRecord({ section, row })}
                      />
                    </TabsContent>
                  );
                })}
            </Tabs>
          </FadeInItem>
        </FadeIn>
      ) : null}

      {personalOpen && editValue ? (
        <PersonalEditDialog
          open
          busy={update.isPending || uploadPhoto.isPending}
          canEditHr={profile.data?.canEditHrFields === true}
          initial={editValue}
          lookups={lookups.data}
          onClose={() => setPersonalOpen(false)}
          onSave={async (value) => {
            await update.mutateAsync(blankDatesAndIds(value));
            setPersonalOpen(false);
          }}
          onPhoto={(file) => uploadPhoto.mutate(file)}
        />
      ) : null}

      {record ? (
        <RecordEditDialog
          key={`${record.section.key}-${String(record.row?.id ?? 'new')}`}
          section={record.section}
          initial={record.row}
          busy={saveRecord.isPending || deleteRecord.isPending}
          onClose={() => setRecord(null)}
          onSave={async (value) => {
            const file = value.file instanceof File ? value.file : null;
            const payload = cleanRecordPayload(record.section, value);
            if (record.section.key === 'documents' && !record.row?.id && !file && !payload.fileUrl) {
              notify.warning('Choose a document file or enter a file URL.');
              return;
            }
            await saveRecord.mutateAsync({
              id: typeof record.row?.id === 'string' ? record.row.id : undefined,
              dto: payload,
              file,
            });
            setRecord(null);
          }}
          onDelete={
            typeof record.row?.id === 'string'
              ? async () => {
                  await deleteRecord.mutateAsync(String(record.row?.id));
                  setRecord(null);
                }
              : undefined
          }
        />
      ) : null}
    </MemberScreen>
  );
}

export default memberOnly(MyProfileScreen, 'E-12', 'My Profile');
