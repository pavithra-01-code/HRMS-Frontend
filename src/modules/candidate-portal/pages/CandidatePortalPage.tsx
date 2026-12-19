import { Pencil, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Navigate, useParams, useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
// ApiError handled by normalizeApiError
import { candidatePortalApi, type PortalSession } from "../api/candidatePortal.api";
import { DOC, DIAL, PERSONAL_PANES, PERSONAL_SECTIONS, STEP_LABELS, accountTypeOptions, asList, asRecord, blankId, countryOptions, educationType, employmentTypeOptions, experiencePeriod, familyRelationOptions, flag, formatDisplayDate, genderOptions, isIndia, maritalOptions, qualificationOptions, skillLevelOptions, text } from "../constants/portal.constants";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Field, FileChoose, PhotoCapture, PortalModal, RecordTable, SelectField, SignaturePad } from "../components/PortalUI";
import "./candidate-portal.css";
// Asset CSS not needed in new template

function messageOf(error: unknown) { return error instanceof Error ? error.message : "Request failed."; }

type Editor = { section: string; index: number | null };

const emptyFamily = { dependentName: "", relationship: "Father", dateOfBirth: "", occupation: "", gender: "Male", contactPhone: "", useAsEmergencyContact: false };
const emptyReference = { referenceName: "", organization: "", designation: "", phone: "", email: "" };
const emptyExperience = { companyName: "", jobTitle: "", employmentType: "Full-time", startDate: "", endDate: "", isCurrent: false, location: "", skills: "", lastCtc: "", reasonForLeaving: "", responsibilities: "" };
const emptyEducation = { entryId: "", qualification: "UG", institution: "", degree: "", specialisation: "", endYear: "", percentage: "" };
const emptySkill = { skillName: "", skillCategory: "", proficiencyLevel: "Intermediate" };
const emptyContact = { contactName: "", relationship: "Parent", phone: "", email: "" };

export function OnboardingPortalRedirect() {
  const [params] = useSearchParams();
  const token = params.get("token")?.trim();
  if (!token) return <InvalidLink reason="Missing onboarding token." />;
  return <Navigate to={`/onboard/${encodeURIComponent(token)}`} replace />;
}

export function CandidatePortalPage() {
  const { token = "" } = useParams();
  const queryClient = useQueryClient();
  const [personalKey, setPersonalKey] = useState("personal");
  const [personalPane, setPersonalPane] = useState("basic");
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [acceptedName, setAcceptedName] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [family, setFamily] = useState(emptyFamily);
  const [reference, setReference] = useState(emptyReference);
  const [experience, setExperience] = useState(emptyExperience);
  const [education, setEducation] = useState(emptyEducation);
  const [educationOpen, setEducationOpen] = useState(false);
  const [educationIndex, setEducationIndex] = useState<number | null>(null);
  const [skill, setSkill] = useState(emptySkill);
  const [contact, setContact] = useState(emptyContact);
  const [ackChecked, setAckChecked] = useState(false);
  const [fresherAsk, setFresherAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pendingDocs, setPendingDocs] = useState<Record<string, File>>({});
  const [docErrors, setDocErrors] = useState<Record<string, string>>({});

  const sessionQuery = useQuery({
    queryKey: ["candidate-portal", token],
    queryFn: () => candidatePortalApi.open(token),
    enabled: Boolean(token),
    retry: false
  });

  const session = sessionQuery.data;
  const profile = { ...asRecord(session?.profile), ...draft };
  const step = session?.progress.currentStep || session?.steps[0] || "personal";
  const stepIndex = Math.max(0, (session?.steps ?? []).indexOf(step));
  const personalIndex = PERSONAL_SECTIONS.findIndex((item) => item.key === personalKey);
  const paneIndex = PERSONAL_PANES.findIndex((item) => item.key === personalPane);

  useEffect(() => {
    if (session?.progress.personalSection) setPersonalKey(session.progress.personalSection);
  }, [session?.invitationId]);

  useEffect(() => {
    if (session?.profile) setDraft({});
  }, [session?.invitationId, session?.status]);

  const save = useMutation({
    mutationFn: (next: { profile?: Record<string, unknown>; currentStep?: string; personalSection?: string }) =>
      candidatePortalApi.saveProfile(token, { ...profile, ...(next.profile ?? {}) }, next.currentStep ?? step, next.personalSection ?? personalKey),
    onSuccess: (data) => queryClient.setQueryData(["candidate-portal", token], data),
    onError: (error: unknown) => toast.error(messageOf(error))
  });

  const upload = useMutation({
    mutationFn: ({ type, file }: { type: string; file: File }) => candidatePortalApi.upload(token, type, file),
    onSuccess: (data, vars) => {
      queryClient.setQueryData(["candidate-portal", token], data);
      toast.success(vars.type === DOC.esign || vars.type === DOC.signature ? "Signature confirmed." : "File uploaded.");
    },
    onError: (error: unknown) => toast.error(messageOf(error))
  });

  const ack = useMutation({
    mutationFn: (policyGuid: string) => candidatePortalApi.acknowledge(token, policyGuid, acceptedName.trim()),
    onSuccess: (data) => {
      queryClient.setQueryData(["candidate-portal", token], data);
      toast.success("Policy acknowledged.");
    },
    onError: (error: unknown) => toast.error(messageOf(error))
  });

  const quizMut = useMutation({
    mutationFn: () => {
      const questions = session?.quiz?.questions ?? [];
      const payload = questions.map((question) => ({ questionId: question.id, optionId: answers[question.id] || "" }));
      if (payload.some((item) => !item.optionId)) throw new Error("Answer every quiz question.");
      return candidatePortalApi.submitQuiz(token, payload, session?.quiz?.id);
    },
    onSuccess: (result) => {
      queryClient.setQueryData(["candidate-portal", token], result.session);
      toast.success(result.attempt.passed ? `Passed with ${result.attempt.percent}%` : `Score ${result.attempt.percent}%. Try again.`);
    },
    onError: (error: unknown) => toast.error(messageOf(error))
  });

  const watch = useMutation({
    mutationFn: (videoGuid: string) => candidatePortalApi.videoProgress(token, { videoGuid, watchedPercent: 100, lastPositionSeconds: 0, durationSeconds: 0 }),
    onSuccess: (data) => queryClient.setQueryData(["candidate-portal", token], data),
    onError: (error: unknown) => toast.error(messageOf(error))
  });

  const finish = useMutation({
    mutationFn: () => candidatePortalApi.submit(token),
    onSuccess: (data) => {
      queryClient.setQueryData(["candidate-portal", token], data);
      toast.success("Onboarding submitted.");
    },
    onError: (error: unknown) => toast.error(messageOf(error))
  });

  if (!token) return <InvalidLink reason="Missing onboarding token." />;
  if (sessionQuery.isError) return <InvalidLink reason={messageOf(sessionQuery.error)} />;
  if (!session) {
    return (
      <div className="cand-portal">
        <div className="cand-invalid">
          <p>Opening your onboarding portal…</p>
        </div>
      </div>
    );
  }

  const current = session;
  const locked = current.readOnly || current.status === "Submitted";
  const country = text(profile.country) || "India";
  const india = isIndia(country);

  function setField(name: string, value: unknown) {
    setDraft((currentDraft) => ({ ...currentDraft, [name]: value }));
  }

  async function persist(extra?: { currentStep?: string; personalSection?: string; profile?: Record<string, unknown> }) {
    const nextProfile = { ...profile, ...(extra?.profile ?? {}) };
    const data = await save.mutateAsync({
      profile: nextProfile,
      currentStep: extra?.currentStep ?? step,
      personalSection: extra?.personalSection ?? personalKey
    });
    setDraft({});
    return data;
  }

  function replaceList(key: string, items: Record<string, unknown>[]) {
    void persist({ profile: { [key]: items } });
  }

  function openEditor(section: string, index: number | null) {
    if (section === "family") {
      const item = index == null ? emptyFamily : (asList(profile.dependents)[index] ?? emptyFamily);
      setFamily({
        dependentName: text(item.dependentName),
        relationship: text(item.relationship) || "Father",
        dateOfBirth: text(item.dateOfBirth).slice(0, 10),
        occupation: text(item.occupation),
        gender: text(item.gender) || "Male",
        contactPhone: text(item.contactPhone),
        useAsEmergencyContact: flag(item.useAsEmergencyContact)
      });
    }
    if (section === "references") {
      const item = index == null ? emptyReference : (asList(profile.references)[index] ?? emptyReference);
      setReference({
        referenceName: text(item.referenceName),
        organization: text(item.organization),
        designation: text(item.designation),
        phone: text(item.phone),
        email: text(item.email)
      });
    }
    if (section === "experience") {
      const item = index == null ? emptyExperience : (asList(profile.experience)[index] ?? emptyExperience);
      setExperience({
        companyName: text(item.companyName),
        jobTitle: text(item.jobTitle),
        employmentType: text(item.employmentType) || "Full-time",
        startDate: text(item.startDate).slice(0, 10),
        endDate: text(item.endDate).slice(0, 10),
        isCurrent: flag(item.isCurrent),
        location: text(item.location),
        skills: text(item.skills),
        lastCtc: text(item.lastCtc),
        reasonForLeaving: text(item.reasonForLeaving),
        responsibilities: text(item.responsibilities)
      });
    }
    if (section === "skills") {
      const item = index == null ? emptySkill : (asList(profile.skills)[index] ?? emptySkill);
      setSkill({
        skillName: text(item.skillName),
        skillCategory: text(item.skillCategory),
        proficiencyLevel: text(item.proficiencyLevel) || "Intermediate"
      });
    }
    if (section === "contacts") {
      const item = index == null ? emptyContact : (asList(profile.contacts)[index] ?? emptyContact);
      setContact({
        contactName: text(item.contactName),
        relationship: text(item.relationship) || "Parent",
        phone: text(item.phone),
        email: text(item.email)
      });
    }
    setEditor({ section, index });
  }

  function upsert(key: string, index: number | null, item: Record<string, unknown>) {
    const list = asList(profile[key]);
    const entry = { entryId: index == null ? blankId() : text(list[index]?.entryId) || blankId(), ...item };
    const next = index == null ? [...list, entry] : list.map((row, i) => (i === index ? { ...row, ...entry } : row));
    setEditor(null);
    replaceList(key, next);
  }

  function removeAt(key: string, index: number) {
    replaceList(key, asList(profile[key]).filter((_, i) => i !== index));
    setEditor(null);
  }

  function saveFamily() {
    if (!family.dependentName.trim()) { toast.error("Name is required."); return; }
    let dependents = asList(profile.dependents);
    const entryId = editor?.index == null ? blankId() : text(dependents[editor.index]?.entryId) || blankId();
    const record = { ...family, entryId };
    if (editor?.index == null) dependents = [...dependents, record];
    else dependents = dependents.map((row, i) => (i === editor.index ? { ...row, ...record } : row));
    if (family.useAsEmergencyContact) {
      dependents = dependents.map((row) => row.entryId === entryId ? row : { ...row, useAsEmergencyContact: false });
      const contacts = asList(profile.contacts).filter((row) => text(row.linkedDependentId) !== entryId);
      contacts.push({
        entryId: blankId(),
        linkedDependentId: entryId,
        contactName: family.dependentName,
        relationship: family.relationship,
        phone: family.contactPhone,
        email: ""
      });
      setEditor(null);
      void persist({ profile: { dependents, contacts } });
      return;
    }
    setEditor(null);
    void persist({
      profile: {
        dependents,
        contacts: asList(profile.contacts).filter((row) => text(row.linkedDependentId) !== entryId)
      }
    });
  }

  function validatePersonalPane() {
    if (personalPane === "basic") {
      const firstName = (text(profile.firstName) || current.firstName).trim();
      const lastName = (text(profile.lastName) || current.lastName).trim();
      if (!firstName || !lastName) { toast.error("First name and last name are required."); return false; }
      if (!text(profile.dateOfBirth) || !text(profile.gender)) { toast.error("Date of birth and gender are required."); return false; }
    }
    if (personalPane === "contact") {
      if (!text(profile.phone)) { toast.error("Mobile number is required."); return false; }
    }
    if (personalPane === "address") {
      if (!text(profile.addressLine1) || !text(profile.city) || !text(profile.state) || !text(profile.postalCode)) {
        toast.error("Present address, city, state and postal code are required.");
        return false;
      }
    }
    return true;
  }

  function validateEducation() {
    const rows = asList(profile.education);
    const has = (type: string) => rows.some((item) => educationType(item.qualification) === type && text(item.institution) && text(item.endYear));
    if (!has("SSLC")) { toast.error("SSLC education is required."); return false; }
    if (!has("HSC")) { toast.error("HSC education is required."); return false; }
    if (!has("UG")) { toast.error("UG education is required."); return false; }
    return true;
  }

  function fieldIdFor(type: string) {
    return `doc-field-${type.replace(/\s+/g, "-").toLowerCase()}`;
  }

  function docReady(type: string, documents = current.documents) {
    if (pendingDocs[type]) return true;
    return documents.some((item) =>
      item.documentType.localeCompare(type, undefined, { sensitivity: "accent" }) === 0
      && String(item.status || "").toLowerCase() !== "rejected"
      && Boolean(item.fileName || item.fileUrl));
  }

  function fileLabel(type: string) {
    return pendingDocs[type]?.name
      || current.documents.find((item) => item.documentType.localeCompare(type, undefined, { sensitivity: "accent" }) === 0)?.fileName
      || null;
  }

  function chooseDoc(type: string, file: File) {
    if (file.size > 5 * 1024 * 1024) {
      setDocErrors((errors) => ({ ...errors, [type]: "File must be 5 MB or smaller." }));
      toast.error("File must be 5 MB or smaller.");
      return;
    }
    setPendingDocs((currentPending) => ({ ...currentPending, [type]: file }));
    setDocErrors((errors) => {
      const next = { ...errors };
      delete next[type];
      return next;
    });
    upload.mutate({ type, file }, {
      onSuccess: (data) => {
        if (data.documents.some((item) => item.documentType.localeCompare(type, undefined, { sensitivity: "accent" }) === 0)) {
          setPendingDocs((currentPending) => {
            const next = { ...currentPending };
            delete next[type];
            return next;
          });
        }
      }
    });
  }

  function saveSignature(file: File) {
    if (locked || upload.isPending) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File must be 5 MB or smaller.");
      return;
    }
    upload.mutate({ type: DOC.esign, file });
  }

  function validateDocuments(session?: PortalSession) {
    const docs = session?.documents ?? current.documents;
    const source = { ...profile, ...asRecord(session?.profile) };
    const countryNow = text(source.country) || "India";
    const indiaNow = isIndia(countryNow);
    const nextErrors: Record<string, string> = {};
    const ready = (type: string) => docReady(type, docs) || Boolean(pendingDocs[type]);

    if (indiaNow) {
      const aadhaar = text(source.aadhaarNumber).replace(/\D/g, "");
      if (aadhaar.length !== 12) nextErrors.aadhaarNumber = "Aadhaar Number must be 12 digits.";
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(text(source.panNumber).toUpperCase())) nextErrors.panNumber = "Enter a valid PAN Number.";
      if (!ready(DOC.aadhaar)) nextErrors[DOC.aadhaar] = "Aadhaar copy is required.";
      if (!ready(DOC.pan)) nextErrors[DOC.pan] = "PAN copy is required.";
    } else if (!text(source.taxId) || !ready(DOC.trn)) {
      if (!text(source.taxId)) nextErrors.taxId = "Tax No (TRN) is required.";
      if (!ready(DOC.trn)) nextErrors[DOC.trn] = "Tax document is required.";
    }
    if (text(source.passportNumber) && !ready(DOC.passport)) nextErrors[DOC.passport] = "Passport copy is required when Passport Number is provided.";
    if (text(source.uanNumber) && !ready(DOC.uan)) nextErrors[DOC.uan] = "UAN copy is required when UAN is provided.";
    if (text(source.visaNumber) && !ready(DOC.visa)) nextErrors[DOC.visa] = "Visa document is required when Visa Number is provided.";
    const skip = new Set([DOC.aadhaar, DOC.pan, DOC.trn, DOC.passport, DOC.uan, DOC.visa, DOC.photo, DOC.esign, DOC.signature].map((item) => item.toLowerCase()));
    for (const type of (session?.requiredDocumentTypes ?? current.requiredDocumentTypes)) {
      const lower = type.toLowerCase();
      if (skip.has(lower) || lower.startsWith("education certificate/") || lower.startsWith("experience certificate/")) continue;
      if (!ready(type)) nextErrors[type] = `${type} is required.`;
    }

    setDocErrors(nextErrors);
    const firstKey = Object.keys(nextErrors)[0];
    if (!firstKey) return true;
    toast.error(nextErrors[firstKey]);
    const target = firstKey === "aadhaarNumber" ? "aadhaar-number"
      : firstKey === "panNumber" ? "pan-number"
      : firstKey === "taxId" ? "trn-number"
      : firstKey.replace(/\s+/g, "-").toLowerCase();
    document.getElementById(`doc-field-${target}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }

  async function goNext() {
    if (busy || locked) return;
    setBusy(true);
    try {
      if (step === "personal") {
        if (personalKey === "personal") {
          if (!validatePersonalPane()) return;
          if (paneIndex < PERSONAL_PANES.length - 1) {
            const nextPane = PERSONAL_PANES[paneIndex + 1];
            if (!nextPane) return;
            setPersonalPane(nextPane.key);
            await persist({ personalSection: "personal" });
            return;
          }
        }
        if (personalKey === "experience" && !flag(profile.isFresher) && asList(profile.experience).length === 0) {
          setFresherAsk(true);
          return;
        }
        if (personalKey === "education" && !validateEducation()) return;
        if (personalKey === "contacts" && !asList(profile.contacts).some((item) => text(item.contactName) && text(item.phone))) {
          toast.error("At least one emergency contact is required.");
          return;
        }
        if (personalIndex < PERSONAL_SECTIONS.length - 1) {
          const next = PERSONAL_SECTIONS[personalIndex + 1];
          if (!next) return;
          setPersonalKey(next.key);
          await persist({ personalSection: next.key });
          return;
        }
      }
      if (step === "documents") {
        try {
          const latest = await persist();
          let session = latest;
          for (const [type, file] of Object.entries(pendingDocs)) {
            session = await upload.mutateAsync({ type, file });
          }
          setPendingDocs({});
          if (!validateDocuments(session)) return;
        } catch {
          return;
        }
      }
      if (step === "quiz" && !current.progress.quizComplete) {
        quizMut.mutate();
        return;
      }
      const nextStep = current.steps[stepIndex + 1];
      if (!nextStep) return;
      await persist({ currentStep: nextStep });
    } finally {
      setBusy(false);
    }
  }

  async function goPrev() {
    if (step === "personal" && personalKey === "personal" && paneIndex > 0) {
      const prevPane = PERSONAL_PANES[paneIndex - 1];
      if (!prevPane) return;
      setPersonalPane(prevPane.key);
      return;
    }
    if (step === "personal" && personalIndex > 0) {
      const prev = PERSONAL_SECTIONS[personalIndex - 1];
      if (!prev) return;
      setPersonalKey(prev.key);
      await persist({ personalSection: prev.key });
      return;
    }
    const prevStep = current.steps[stepIndex - 1];
    if (!prevStep) return;
    await persist({ currentStep: prevStep });
  }

  function saveEducation() {
    if (!education.institution.trim() || !education.endYear.trim()) {
      toast.error("Institution and year of passing are required.");
      return;
    }
    const type = educationType(education.qualification);
    const rows = asList(profile.education);
    if ((type === "SSLC" || type === "HSC") && rows.some((item, i) => educationType(item.qualification) === type && i !== educationIndex)) {
      toast.error(`${type} education already exists`);
      return;
    }
    if ((type === "UG" || type === "PG") && !education.degree.trim()) {
      toast.error("Degree is required.");
      return;
    }
    upsert("education", educationIndex, { ...education, entryId: education.entryId || blankId() });
    setEducationOpen(false);
    setEducationIndex(null);
    setEducation(emptyEducation);
  }

  const nextLabel = step === "personal" && personalKey === "personal" && paneIndex < PERSONAL_PANES.length - 1
    ? "Next →"
    : step === "personal" && personalIndex < PERSONAL_SECTIONS.length - 1
      ? "Next →"
      : step === "personal"
        ? "Save & continue"
        : step === "quiz" && !current.progress.quizComplete
          ? "Submit quiz"
          : "Continue";

  const docOf = (type: string) => current.documents.find((item) => item.documentType.localeCompare(type, undefined, { sensitivity: "accent" }) === 0);
  const fileUrl = (type: string) => candidatePortalApi.fileUrl(token, type);
  function clearDoc(type: string) {
    setPendingDocs((currentPending) => {
      const next = { ...currentPending };
      delete next[type];
      return next;
    });
  }
  function filePick(type: string) {
    const pending = pendingDocs[type];
    const saved = docOf(type);
    return {
      fileName: fileLabel(type),
      pendingFile: pending ?? null,
      previewUrl: saved && !pending ? fileUrl(type) : null,
      saved: Boolean(saved && !pending),
      onFile: (file: File) => chooseDoc(type, file),
      onRemove: () => clearDoc(type)
    };
  }
  const extraRequiredDocs = current.requiredDocumentTypes.filter((type) => {
    const lower = type.toLowerCase();
    return ![DOC.aadhaar, DOC.pan, DOC.trn, DOC.passport, DOC.uan, DOC.visa, DOC.photo, DOC.esign, DOC.signature].some((item) => item.toLowerCase() === lower)
      && !lower.startsWith("education certificate/")
      && !lower.startsWith("experience certificate/");
  });

  return (
    <div className="cand-portal">
      <div className="cand-portal__shell">
        <div className="cand-portal__brand">
          <BrandLogo />
        </div>
        <p className="cand-portal__kicker">Candidate onboarding</p>
        <h1 className="cand-portal__title">{current.firstName} {current.lastName}</h1>
        <p className="cand-portal__sub">
          {current.companyName}
          <span>Complete your onboarding steps below.</span>
        </p>
        <div className="cand-stepper">
          <span className="cand-stepper__track" aria-hidden />
          <span
            className="cand-stepper__fill"
            aria-hidden
            style={{
              width: `${(stepIndex / Math.max(current.steps.length - 1, 1)) * 88}%`,
            }}
          />
          {current.steps.map((item, index) => (
            <button
              key={item}
              type="button"
              className={`cand-step${item === step ? " is-active" : ""}${index < stepIndex ? " is-done" : ""}`}
              onClick={() => { void persist({ currentStep: item }); }}
            >
              <div className="cand-step__dot">{index + 1}</div>
              <span className="cand-step__label">{STEP_LABELS[item] ?? item}</span>
            </button>
          ))}
        </div>
        <div className="cand-card">
          {step === "personal" ? (
            <>
              <div className="cand-card__head">
                <h2>Personal &amp; profile details</h2>
                <span className="cand-step-chip">Step {personalIndex + 1} of {PERSONAL_SECTIONS.length}</span>
              </div>
              <div className="cand-substepper">
                {PERSONAL_SECTIONS.map((item, index) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`cand-substep${item.key === personalKey ? " is-active" : ""}${index < personalIndex ? " is-done" : ""}`}
                    onClick={() => { setPersonalKey(item.key); void persist({ personalSection: item.key }); }}
                  >
                    <span className="cand-substep__n">{index < personalIndex ? "✓" : index + 1}</span>
                    {item.label}
                  </button>
                ))}
              </div>

              {personalKey === "personal" ? (
                <>
                  <div className="cand-pane-nav">
                    {PERSONAL_PANES.map((item) => (
                      <button key={item.key} type="button" className={item.key === personalPane ? "is-active" : ""} onClick={() => { if (item.key === personalPane || PERSONAL_PANES.findIndex((pane) => pane.key === item.key) <= paneIndex || validatePersonalPane()) setPersonalPane(item.key); }}>
                        {item.label}
                      </button>
                    ))}
                  </div>
                  {personalPane === "basic" ? (
                    <div className="row g-3">
                      <Field label="First Name" required span={4}><input className="form-control" value={text(profile.firstName) || current.firstName} disabled /></Field>
                      <Field label="Middle Name" span={4}><input className="form-control" value={text(profile.middleName)} disabled={locked} onChange={(event) => setField("middleName", event.target.value)} /></Field>
                      <Field label="Last Name" required span={4}><input className="form-control" value={text(profile.lastName) || current.lastName} disabled /></Field>
                      <Field label="Date of Birth" required span={4}><input type="date" className="form-control" value={text(profile.dateOfBirth).slice(0, 10)} disabled={locked} onChange={(event) => setField("dateOfBirth", event.target.value)} /></Field>
                      <SelectField label="Gender" required span={4} value={text(profile.gender)} options={genderOptions} placeholder="Select gender" disabled={locked} onChange={(value) => setField("gender", value)} />
                      <SelectField label="Marital Status" span={4} value={text(profile.maritalStatus)} options={maritalOptions} placeholder="Select marital status" disabled={locked} onChange={(value) => setField("maritalStatus", value)} />
                      <Field label="Nationality" span={4}><input className="form-control" value={text(profile.nationality)} disabled={locked} onChange={(event) => setField("nationality", event.target.value)} /></Field>
                      <Field label="Blood Group" span={4}><input className="form-control" placeholder="e.g. O+" value={text(profile.bloodGroup)} disabled={locked} onChange={(event) => setField("bloodGroup", event.target.value)} /></Field>
                    </div>
                  ) : null}
                  {personalPane === "contact" ? (
                    <div className="row g-3">
                      <Field label="Email (from invitation)" span={6}><input className="form-control" value={current.personalEmail} disabled /></Field>
                      <SelectField label="Country" required span={6} value={country} options={countryOptions} placeholder="Select country" disabled={locked} onChange={(value) => setField("country", value)} />
                      <Field label="Mobile number" required span={6}>
                        <div className="input-group">
                          <span className="input-group-text">{DIAL[country] ?? "+—"}</span>
                          <input className="form-control" inputMode="numeric" placeholder="Select country first" value={text(profile.phone)} disabled={locked} onChange={(event) => setField("phone", event.target.value)} />
                        </div>
                      </Field>
                    </div>
                  ) : null}
                  {personalPane === "address" ? (
                    <div className="row g-3">
                      <Field label="Address Line 1" required span={12}><input className="form-control" value={text(profile.addressLine1)} disabled={locked} onChange={(event) => setField("addressLine1", event.target.value)} /></Field>
                      <Field label="Address Line 2" span={12}><input className="form-control" value={text(profile.addressLine2)} disabled={locked} onChange={(event) => setField("addressLine2", event.target.value)} /></Field>
                      <Field label="City" required span={4}><input className="form-control" value={text(profile.city)} disabled={locked} onChange={(event) => setField("city", event.target.value)} /></Field>
                      <Field label="State" required span={4}><input className="form-control" value={text(profile.state)} disabled={locked} onChange={(event) => setField("state", event.target.value)} /></Field>
                      <Field label="Postal Code" required span={4}><input className="form-control" value={text(profile.postalCode)} disabled={locked} onChange={(event) => setField("postalCode", event.target.value)} /></Field>
                      <div className="col-12">
                        <div className="form-check">
                          <input className="form-check-input" type="checkbox" id="sameAddr" checked={flag(profile.sameAsPresentAddress)} disabled={locked} onChange={(event) => {
                            const checked = event.target.checked;
                            setDraft((currentDraft) => ({
                              ...currentDraft,
                              sameAsPresentAddress: checked,
                              permAddressLine1: checked ? text(profile.addressLine1) : text(profile.permAddressLine1),
                              permAddressLine2: checked ? text(profile.addressLine2) : text(profile.permAddressLine2),
                              permCity: checked ? text(profile.city) : text(profile.permCity),
                              permState: checked ? text(profile.state) : text(profile.permState),
                              permPostalCode: checked ? text(profile.postalCode) : text(profile.permPostalCode),
                              permCountry: checked ? country : text(profile.permCountry)
                            }));
                          }} />
                          <label className="form-check-label" htmlFor="sameAddr">Permanent address same as present</label>
                        </div>
                      </div>
                      <Field label="Permanent Address Line 1" span={12}><input className="form-control" value={text(profile.permAddressLine1)} disabled={locked || flag(profile.sameAsPresentAddress)} onChange={(event) => setField("permAddressLine1", event.target.value)} /></Field>
                      <Field label="Permanent Address Line 2" span={12}><input className="form-control" value={text(profile.permAddressLine2)} disabled={locked || flag(profile.sameAsPresentAddress)} onChange={(event) => setField("permAddressLine2", event.target.value)} /></Field>
                      <Field label="Permanent City" span={4}><input className="form-control" value={text(profile.permCity)} disabled={locked || flag(profile.sameAsPresentAddress)} onChange={(event) => setField("permCity", event.target.value)} /></Field>
                      <Field label="Permanent State" span={4}><input className="form-control" value={text(profile.permState)} disabled={locked || flag(profile.sameAsPresentAddress)} onChange={(event) => setField("permState", event.target.value)} /></Field>
                      <Field label="Permanent Postal Code" span={4}><input className="form-control" value={text(profile.permPostalCode)} disabled={locked || flag(profile.sameAsPresentAddress)} onChange={(event) => setField("permPostalCode", event.target.value)} /></Field>
                      <SelectField label="Permanent Country" span={4} value={text(profile.permCountry)} options={countryOptions} disabled={locked || flag(profile.sameAsPresentAddress)} onChange={(value) => setField("permCountry", value)} />
                    </div>
                  ) : null}
                  {personalPane === "other" ? (
                    <div className="row g-3">
                      <div className="col-12">
                        <h6 className="mb-0">Compensation &amp; joining</h6>
                        <p className="small cand-muted mb-0">Used on the HR onboarding pack (Current / Expected CTC, Notice period).</p>
                      </div>
                      <Field label="Current CTC" span={4}><input className="form-control" value={text(profile.currentCtc)} disabled={locked} onChange={(event) => setField("currentCtc", event.target.value)} /></Field>
                      <Field label="Expected CTC" span={4}><input className="form-control" value={text(profile.expectedCtc)} disabled={locked} onChange={(event) => setField("expectedCtc", event.target.value)} /></Field>
                      <Field label="Notice Period" span={4}><input className="form-control" value={text(profile.noticePeriod)} disabled={locked} onChange={(event) => setField("noticePeriod", event.target.value)} /></Field>
                    </div>
                  ) : null}
                </>
              ) : null}

              {personalKey === "family" ? (
                <RecordTable
                  hint="Add family members / nominees (including Father and Mother)."
                  locked={locked}
                  onAdd={() => openEditor("family", null)}
                  onEdit={(index) => openEditor("family", index)}
                  columns={[
                    { key: "dependentName", label: "Name" },
                    { key: "relationship", label: "Relationship" },
                    { key: "gender", label: "Gender" },
                    { key: "dob", label: "DOB" },
                    { key: "occupation", label: "Occupation" },
                    { key: "emergency", label: "Emergency" }
                  ]}
                  rows={asList(profile.dependents).map((item) => ({
                    ...item,
                    dob: formatDisplayDate(item.dateOfBirth),
                    emergency: flag(item.useAsEmergencyContact) ? "Yes" : ""
                  }))}
                />
              ) : null}

              {personalKey === "references" ? (
                <RecordTable
                  hint="Add or edit reference records."
                  locked={locked}
                  onAdd={() => openEditor("references", null)}
                  onEdit={(index) => openEditor("references", index)}
                  columns={[
                    { key: "referenceName", label: "Name" },
                    { key: "organization", label: "Organization" },
                    { key: "phone", label: "Phone" }
                  ]}
                  rows={asList(profile.references)}
                />
              ) : null}

              {personalKey === "experience" ? (
                <>
                  <div className="form-check mb-3">
                    <input className="form-check-input" type="checkbox" id="fresher" checked={flag(profile.isFresher)} disabled={locked} onChange={(event) => setField("isFresher", event.target.checked)} />
                    <label className="form-check-label" htmlFor="fresher">I am a fresher (no prior work experience)</label>
                  </div>
                  {!flag(profile.isFresher) ? (
                    <RecordTable
                      hint="Add or edit work experience records."
                      locked={locked}
                      onAdd={() => openEditor("experience", null)}
                      onEdit={(index) => openEditor("experience", index)}
                      columns={[
                        { key: "companyName", label: "Company" },
                        { key: "jobTitle", label: "Title" },
                        { key: "period", label: "Period" },
                        { key: "location", label: "Location" }
                      ]}
                      rows={asList(profile.experience).map((item) => ({ ...item, period: experiencePeriod(item) }))}
                    />
                  ) : null}
                </>
              ) : null}

              {personalKey === "education" ? (
                <>
                  <p className="cand-muted">Add your education records below. SSLC, HSC and at least one UG are required. PG is optional.</p>
                  {asList(profile.education).length === 0 ? (
                    <div className="cand-education-empty cand-muted">No education records yet. Click <strong>Add Education</strong> to get started.</div>
                  ) : asList(profile.education).map((item, index) => (
                    <div key={text(item.entryId) || index} className="cand-education-card">
                      <div>
                        <div className="cand-education-card-type">{educationType(item.qualification) || "Education"}</div>
                        <div>Institution: {text(item.institution)}</div>
                        {text(item.degree) ? <div>Degree: {text(item.degree)}</div> : null}
                        {text(item.specialisation) ? <div>Specialisation: {text(item.specialisation)}</div> : null}
                        {text(item.endYear) ? <div>Year: {text(item.endYear)}</div> : null}
                      </div>
                      <button type="button" className="btn btn-sm btn-outline-secondary" disabled={locked} onClick={() => {
                        setEducationIndex(index);
                        setEducation({
                          entryId: text(item.entryId) || blankId(),
                          qualification: educationType(item.qualification) || "UG",
                          institution: text(item.institution),
                          degree: text(item.degree),
                          specialisation: text(item.specialisation),
                          endYear: text(item.endYear),
                          percentage: text(item.percentage)
                        });
                        setEducationOpen(true);
                      }} title="Edit" aria-label="Edit"><Pencil className="size-4" aria-hidden /></button>
                    </div>
                  ))}
                  {educationOpen ? (
                    <div className="cand-education-form-card">
                      <h6 className="mb-3">{educationIndex == null ? "Add Education" : "Edit Education"}</h6>
                      <div className="row g-3">
                        <SelectField label="Education Type" required span={6} value={education.qualification} options={qualificationOptions} onChange={(value) => setEducation((currentEdu) => ({ ...currentEdu, qualification: value }))} />
                        <Field label="Institution" required span={6}><input className="form-control" value={education.institution} onChange={(event) => setEducation((currentEdu) => ({ ...currentEdu, institution: event.target.value }))} /></Field>
                        {education.qualification === "UG" || education.qualification === "PG" ? (
                          <>
                            <Field label="Degree" required span={6}><input className="form-control" value={education.degree} onChange={(event) => setEducation((currentEdu) => ({ ...currentEdu, degree: event.target.value }))} /></Field>
                            <Field label="Specialisation" span={6}><input className="form-control" value={education.specialisation} onChange={(event) => setEducation((currentEdu) => ({ ...currentEdu, specialisation: event.target.value }))} /></Field>
                          </>
                        ) : null}
                        <Field label="Year of Passing" required span={6}><input className="form-control" value={education.endYear} onChange={(event) => setEducation((currentEdu) => ({ ...currentEdu, endYear: event.target.value }))} /></Field>
                        <Field label="Percentage / Grade" span={6}><input className="form-control" value={education.percentage} onChange={(event) => setEducation((currentEdu) => ({ ...currentEdu, percentage: event.target.value }))} /></Field>
                        <FileChoose
                          label={education.qualification === "SSLC" ? "SSLC Certificate" : education.qualification === "HSC" ? "HSC Certificate" : "Certificate"}
                          required
                          {...filePick(`Education Certificate/${education.entryId || "new"}`)}
                          onFile={(file) => {
                            const entryId = education.entryId || blankId();
                            setEducation((currentEdu) => ({ ...currentEdu, entryId }));
                            upload.mutate({ type: `Education Certificate/${entryId}`, file });
                          }}
                        />
                      </div>
                      <div className="d-flex gap-2 mt-3">
                        <button type="button" className="btn btn-warning btn-sm" onClick={saveEducation}>Save</button>
                        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => { setEducationOpen(false); setEducationIndex(null); }}>Close</button>
                        {educationIndex != null ? <button type="button" className="btn btn-outline-danger btn-sm ms-auto" title="Delete" aria-label="Delete" onClick={() => { removeAt("education", educationIndex); setEducationOpen(false); setEducationIndex(null); }}><Trash2 className="size-4" aria-hidden /></button> : null}
                      </div>
                    </div>
                  ) : null}
                  <button type="button" className="btn btn-warning w-100 mt-3" disabled={locked} onClick={() => { setEducation({ ...emptyEducation, entryId: blankId() }); setEducationIndex(null); setEducationOpen(true); }}>+ Add Education</button>
                </>
              ) : null}

              {personalKey === "skills" ? (
                <RecordTable
                  hint="Add or edit skill records."
                  locked={locked}
                  onAdd={() => openEditor("skills", null)}
                  onEdit={(index) => openEditor("skills", index)}
                  columns={[
                    { key: "skillName", label: "Skill" },
                    { key: "skillCategory", label: "Category" },
                    { key: "proficiencyLevel", label: "Level" }
                  ]}
                  rows={asList(profile.skills)}
                />
              ) : null}

              {personalKey === "bank" ? (
                <div className="row g-3">
                  <Field label="Account Holder Name" span={4}><input className="form-control" value={text(profile.accountHolderName)} disabled={locked} onChange={(event) => setField("accountHolderName", event.target.value)} /></Field>
                  <Field label="Bank Name" span={4}><input className="form-control" value={text(profile.bankName)} disabled={locked} onChange={(event) => setField("bankName", event.target.value)} /></Field>
                  <Field label="Branch" span={4}><input className="form-control" value={text(profile.bankBranch)} disabled={locked} onChange={(event) => setField("bankBranch", event.target.value)} /></Field>
                  <SelectField label="Account Type" span={4} value={text(profile.accountType)} options={accountTypeOptions} disabled={locked} onChange={(value) => setField("accountType", value)} />
                  <Field label="Account Number" span={4}><input className="form-control" value={text(profile.accountNumber)} disabled={locked} onChange={(event) => setField("accountNumber", event.target.value)} /></Field>
                  <Field label="IFSC Code" span={4}><input className="form-control" value={text(profile.ifsc)} disabled={locked} onChange={(event) => setField("ifsc", event.target.value)} /></Field>
                </div>
              ) : null}

              {personalKey === "contacts" ? (
                <RecordTable
                  hint="Add or edit emergency contact records."
                  locked={locked}
                  onAdd={() => openEditor("contacts", null)}
                  onEdit={(index) => openEditor("contacts", index)}
                  columns={[
                    { key: "contactName", label: "Name" },
                    { key: "relationship", label: "Relationship" },
                    { key: "phone", label: "Phone" }
                  ]}
                  rows={asList(profile.contacts)}
                />
              ) : null}
            </>
          ) : null}

          {step === "documents" ? (
            <>
              <h2>Identity &amp; employment documents</h2>
              <p className="cand-muted">Upload your required identity and employment documents. Select your files below, then click <strong>Continue</strong> to save everything.</p>
              {india ? (
                <>
                  <div className="cand-doc-section">
                    <h3>Aadhaar</h3>
                    <div className="row g-3">
                      <Field label="Aadhaar Number" required span={6} error={docErrors.aadhaarNumber} fieldId="doc-field-aadhaar-number">
                        <input className={`form-control${docErrors.aadhaarNumber ? " is-invalid" : ""}`} maxLength={12} inputMode="numeric" value={text(profile.aadhaarNumber)} disabled={locked} onChange={(event) => setField("aadhaarNumber", event.target.value.replace(/\D/g, "").slice(0, 12))} />
                      </Field>
                      <FileChoose label="Aadhaar Copy" required fieldId={fieldIdFor(DOC.aadhaar)} error={docErrors[DOC.aadhaar]} disabled={locked} {...filePick(DOC.aadhaar)} />
                    </div>
                  </div>
                  <div className="cand-doc-section">
                    <h3>Tax Identification</h3>
                    <div className="row g-3">
                      <Field label="PAN Number" required span={6} error={docErrors.panNumber} fieldId="doc-field-pan-number">
                        <input className={`form-control${docErrors.panNumber ? " is-invalid" : ""}`} maxLength={10} style={{ textTransform: "uppercase" }} value={text(profile.panNumber)} disabled={locked} onChange={(event) => setField("panNumber", event.target.value.toUpperCase())} />
                      </Field>
                      <FileChoose label="PAN Copy" required fieldId={fieldIdFor(DOC.pan)} error={docErrors[DOC.pan]} disabled={locked} {...filePick(DOC.pan)} />
                    </div>
                  </div>
                </>
              ) : (
                <div className="cand-doc-section">
                  <h3>Tax Identification</h3>
                  <div className="row g-3">
                    <Field label="Tax No (TRN)" required span={6} error={docErrors.taxId} fieldId="doc-field-trn-number">
                      <input className={`form-control${docErrors.taxId ? " is-invalid" : ""}`} value={text(profile.taxId)} disabled={locked} onChange={(event) => setField("taxId", event.target.value)} />
                    </Field>
                    <FileChoose label="Tax Document" required fieldId={fieldIdFor(DOC.trn)} error={docErrors[DOC.trn]} disabled={locked} {...filePick(DOC.trn)} />
                  </div>
                </div>
              )}
              <div className="cand-doc-section">
                <h3>Passport <span className="cand-doc-optional">(Optional)</span></h3>
                <div className="row g-3">
                  <Field label="Passport Number" span={6}><input className="form-control" value={text(profile.passportNumber)} disabled={locked} onChange={(event) => setField("passportNumber", event.target.value)} /></Field>
                  <Field label="Passport Issue Date" span={6}><input type="date" className="form-control" value={text(profile.passportIssueDate).slice(0, 10)} disabled={locked} onChange={(event) => setField("passportIssueDate", event.target.value)} /></Field>
                  <Field label="Passport Expiry Date" span={6}><input type="date" className="form-control" value={text(profile.passportExpiryDate).slice(0, 10)} disabled={locked} onChange={(event) => setField("passportExpiryDate", event.target.value)} /></Field>
                  <FileChoose label="Passport Copy" optional fieldId={fieldIdFor(DOC.passport)} error={docErrors[DOC.passport]} disabled={locked} {...filePick(DOC.passport)} />
                </div>
              </div>
              <div className="cand-doc-section">
                <h3>UAN <span className="cand-doc-optional">(Optional)</span></h3>
                <div className="row g-3">
                  <Field label="UAN" span={6}><input className="form-control" maxLength={12} inputMode="numeric" value={text(profile.uanNumber)} disabled={locked} onChange={(event) => setField("uanNumber", event.target.value)} /></Field>
                  <FileChoose label="UAN Copy" optional fieldId={fieldIdFor(DOC.uan)} error={docErrors[DOC.uan]} disabled={locked} {...filePick(DOC.uan)} />
                </div>
              </div>
              <div className="cand-doc-section">
                <h3>Visa <span className="cand-doc-optional">(Optional)</span></h3>
                <div className="row g-3">
                  <Field label="Visa Number" span={6}><input className="form-control" value={text(profile.visaNumber)} disabled={locked} onChange={(event) => setField("visaNumber", event.target.value)} /></Field>
                  <Field label="Visa Expiry Date" span={6}><input type="date" className="form-control" value={text(profile.visaExpiryDate).slice(0, 10)} disabled={locked} onChange={(event) => setField("visaExpiryDate", event.target.value)} /></Field>
                  <FileChoose label="Visa Document" optional fieldId={fieldIdFor(DOC.visa)} error={docErrors[DOC.visa]} disabled={locked} {...filePick(DOC.visa)} />
                </div>
              </div>
              {extraRequiredDocs.map((type) => (
                <div className="cand-doc-section" key={type}>
                  <h3>{type}</h3>
                  <div className="row g-3">
                    <FileChoose label={type} required fieldId={fieldIdFor(type)} error={docErrors[type]} disabled={locked} {...filePick(type)} />
                  </div>
                </div>
              ))}
            </>
          ) : null}

          {step === "policies" ? (
            <>
              <h2>Company policies</h2>
              {current.policies.length === 0 ? <p className="cand-muted">No policies are assigned for this template.</p> : current.policies.map((policy) => (
                <div key={policy.id} className="mb-4">
                  <h3 className="h5">{policy.title}{policy.isAcknowledged ? " ✓" : ""}</h3>
                  <div className="cand-policy" dangerouslySetInnerHTML={{ __html: policy.contentHtml }} />
                  {!policy.isAcknowledged && !locked ? (
                    <div className="row g-2 align-items-end">
                      <div className="col-md-8"><label className="form-label">Type your full legal name</label><input className="form-control" value={acceptedName} onChange={(event) => setAcceptedName(event.target.value)} /></div>
                      <div className="col-md-4"><button type="button" className="btn btn-warning w-100" onClick={() => ack.mutate(policy.id)}>Acknowledge</button></div>
                    </div>
                  ) : null}
                </div>
              ))}
            </>
          ) : null}

          {step === "quiz" ? (
            <>
              <h2>{current.quiz?.title || "Onboarding quiz"}</h2>
              <p className="cand-muted">{current.quiz?.instructions || "Answer all questions. Passing mark applies."} Attempts left: {current.quiz?.attemptsRemaining ?? 0}</p>
              {current.progress.quizComplete ? <p className="text-success">Quiz already passed.</p> : (current.quiz?.questions ?? []).map((question) => (
                <div key={question.id} className="mb-3">
                  <div className="fw-semibold mb-2">{question.text}</div>
                  {question.options.map((option) => (
                    <label key={option.id} className="d-block mb-1">
                      <input type="radio" className="me-2" name={question.id} checked={answers[question.id] === option.id} onChange={() => setAnswers((currentAnswers) => ({ ...currentAnswers, [question.id]: option.id }))} />
                      {option.text}
                    </label>
                  ))}
                </div>
              ))}
            </>
          ) : null}

          {step === "video" ? (
            <>
              <h2>{current.videos[0]?.title || "Orientation video"}</h2>
              <p className="cand-muted">{current.videos[0]?.description || ""}</p>
              {current.videos.length === 0 ? <p className="cand-muted">No videos assigned.</p> : current.videos.map((video) => (
                <div key={video.id} className="mb-4">
                  <h3 className="h5">{video.title}{video.isCompleted ? " ✓" : ""}</h3>
                  {video.youtubeVideoId ? <iframe className="cand-video" title={video.title} src={`https://www.youtube.com/embed/${video.youtubeVideoId}`} allowFullScreen /> : null}
                  <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
                    <div className="small cand-muted">Watch progress: {Math.round(Number(video.watchedPercent) || 0)}%</div>
                    {!video.isCompleted && !locked ? <button type="button" className="btn btn-outline-warning btn-sm" onClick={() => watch.mutate(video.id)}>Mark this video complete</button> : null}
                  </div>
                </div>
              ))}
            </>
          ) : null}

          {step === "photo" ? (
            <>
              <h2>Candidate photo</h2>
              <p className="cand-muted">Capture a clear photo or choose an existing image, preview it, then click <strong>Continue</strong> to save.</p>
              <PhotoCapture
                disabled={locked}
                previewUrl={docOf(DOC.photo) ? fileUrl(DOC.photo) : text(profile.photoUrl) || null}
                onFile={(file) => upload.mutate({ type: DOC.photo, file })}
              />
            </>
          ) : null}

          {step === "esign" ? (
            <>
              <h2>Candidate eSign</h2>
              <p className="cand-muted">Draw your signature or upload a signature image, then confirm the signature to use.</p>
              <div className="cand-media-grid">
                <div>
                  <SignaturePad
                    disabled={locked || upload.isPending}
                    onConfirm={saveSignature}
                  />
                  <div className="mt-3">
                    <label className="form-label small">Upload handwritten signature</label>
                    <input type="file" className="form-control form-control-sm" accept="image/png,image/jpeg,image/webp" disabled={locked || upload.isPending} onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) saveSignature(file);
                    }} />
                  </div>
                </div>
                <div className="cand-media-preview">
                  <span className="cand-media-preview-label">Accepted signature</span>
                  {docOf(DOC.esign) || text(profile.signatureUrl) ? <img src={fileUrl(DOC.esign)} alt="Candidate signature preview" /> : <div className="cand-muted small">No confirmed signature yet.</div>}
                </div>
              </div>
            </>
          ) : null}

          {step === "review" ? (
            <>
              <h2>Candidate acknowledgement</h2>
              <dl className="cand-review-dl mb-4">
                <dt>Photo</dt>
                <dd>{docOf(DOC.photo) ? <img className="cand-review-photo" src={fileUrl(DOC.photo)} alt="Profile photo" /> : <span className="cand-muted">Not uploaded</span>}</dd>
                <dt>Signature</dt>
                <dd>{docOf(DOC.esign) ? <img className="cand-review-signature" src={fileUrl(DOC.esign)} alt="Signature" /> : <span className="cand-muted">Provide below to verify before submitting</span>}</dd>
                <dt>Name</dt><dd>{[text(profile.firstName) || current.firstName, text(profile.middleName), text(profile.lastName) || current.lastName].filter(Boolean).join(" ")}</dd>
                <dt>Email</dt><dd>{current.personalEmail}</dd>
                <dt>Phone</dt><dd>{text(profile.phone) || "—"}</dd>
                <dt>Documents</dt><dd>{current.documents.length} uploaded</dd>
                <dt>Policies</dt><dd>{current.policies.filter((item) => item.isAcknowledged).length} / {current.policies.length} acknowledged</dd>
                <dt>Quiz</dt><dd>{current.progress.quizComplete ? "Passed" : "Not taken"}</dd>
                <dt>Video</dt><dd>{current.progress.videoComplete ? "Completed" : "Pending"}</dd>
                <dt>Photo</dt><dd>{current.progress.photoComplete ? "Completed" : "Pending"}</dd>
                <dt>eSign</dt><dd>{current.progress.esignComplete ? "Confirmed" : "Pending"}</dd>
              </dl>
              <div className="cand-signature-block">
                <h3 className="h6">Signature <span className="text-danger">*</span></h3>
                <p className="small cand-muted">Draw your signature below or upload a JPG/PNG image (maximum 5 MB). It will appear on the HR onboarding pack document.</p>
                <SignaturePad disabled={locked || upload.isPending} onConfirm={saveSignature} />
                <div className="mt-2">
                  <label className="form-label small" htmlFor="ackSig">Upload signature image</label>
                  <input id="ackSig" type="file" className="form-control form-control-sm" accept=".jpg,.jpeg,.png,image/jpeg,image/png" disabled={locked || upload.isPending} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) saveSignature(file); }} />
                </div>
              </div>
              {locked ? <p className="text-success">This onboarding pack has been submitted.</p> : (
                <>
                  <div className="form-check mb-3">
                    <input className="form-check-input" type="checkbox" id="candConfirmSubmit" checked={ackChecked} onChange={(event) => setAckChecked(event.target.checked)} />
                    <label className="form-check-label" htmlFor="candConfirmSubmit">I confirm that the information provided is accurate and complete.</label>
                  </div>
                  <button type="button" className="btn btn-warning" disabled={!ackChecked || finish.isPending} onClick={() => finish.mutate()}>{finish.isPending ? "Submitting…" : "Submit onboarding"}</button>
                </>
              )}
            </>
          ) : null}

          <div className="cand-actions">
            {stepIndex === 0 && personalIndex === 0 && paneIndex <= 0 ? (
              <span />
            ) : (
              <button type="button" className="btn cand-btn-ghost" onClick={() => void goPrev()}>
                ← Previous
              </button>
            )}
            {step !== "review" ? (
              <button
                type="button"
                className="btn cand-btn-gold"
                disabled={locked || busy || quizMut.isPending || upload.isPending}
                onClick={() => void goNext()}
              >
                {busy ? "Saving…" : nextLabel}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {editor?.section === "family" ? (
        <PortalModal title={editor.index == null ? "Family Member / Nominee" : "Edit Family Member"} open onClose={() => setEditor(null)} onSave={saveFamily} onDelete={editor.index == null ? undefined : () => removeAt("dependents", editor.index!)}>
          <Field label="Name" required><input className="form-control" value={family.dependentName} onChange={(event) => setFamily((currentFamily) => ({ ...currentFamily, dependentName: event.target.value }))} /></Field>
          <SelectField label="Relationship" value={family.relationship} options={familyRelationOptions} onChange={(value) => setFamily((currentFamily) => ({ ...currentFamily, relationship: value }))} />
          <Field label="Date of Birth"><input type="date" className="form-control" value={family.dateOfBirth} onChange={(event) => setFamily((currentFamily) => ({ ...currentFamily, dateOfBirth: event.target.value }))} /></Field>
          <Field label="Occupation"><input className="form-control" value={family.occupation} onChange={(event) => setFamily((currentFamily) => ({ ...currentFamily, occupation: event.target.value }))} /></Field>
          <SelectField label="Gender" value={family.gender} options={genderOptions} onChange={(value) => setFamily((currentFamily) => ({ ...currentFamily, gender: value }))} />
          <Field label="Contact Phone"><input className="form-control" value={family.contactPhone} onChange={(event) => setFamily((currentFamily) => ({ ...currentFamily, contactPhone: event.target.value }))} /></Field>
          <div className="col-12">
            <div className="form-check">
              <input className="form-check-input" type="checkbox" id="useEmergency" checked={family.useAsEmergencyContact} onChange={(event) => setFamily((currentFamily) => ({ ...currentFamily, useAsEmergencyContact: event.target.checked }))} />
              <label className="form-check-label" htmlFor="useEmergency">Use as Emergency Contact</label>
            </div>
          </div>
        </PortalModal>
      ) : null}

      {editor?.section === "references" ? (
        <PortalModal title="Reference" open onClose={() => setEditor(null)} onSave={() => { if (!reference.referenceName.trim()) { toast.error("Name is required."); return; } upsert("references", editor.index, reference); }} onDelete={editor.index == null ? undefined : () => removeAt("references", editor.index!)}>
          <Field label="Name" required><input className="form-control" value={reference.referenceName} onChange={(event) => setReference((currentRef) => ({ ...currentRef, referenceName: event.target.value }))} /></Field>
          <Field label="Organization"><input className="form-control" value={reference.organization} onChange={(event) => setReference((currentRef) => ({ ...currentRef, organization: event.target.value }))} /></Field>
          <Field label="Designation"><input className="form-control" value={reference.designation} onChange={(event) => setReference((currentRef) => ({ ...currentRef, designation: event.target.value }))} /></Field>
          <Field label="Phone"><input className="form-control" value={reference.phone} onChange={(event) => setReference((currentRef) => ({ ...currentRef, phone: event.target.value }))} /></Field>
          <Field label="Email"><input className="form-control" value={reference.email} onChange={(event) => setReference((currentRef) => ({ ...currentRef, email: event.target.value }))} /></Field>
        </PortalModal>
      ) : null}

      {editor?.section === "experience" ? (
        <PortalModal title="Work Experience" open onClose={() => setEditor(null)} onSave={() => { if (!experience.companyName.trim() || !experience.jobTitle.trim() || !experience.startDate) { toast.error("Company, job title and joining date are required."); return; } upsert("experience", editor.index, experience); }} onDelete={editor.index == null ? undefined : () => removeAt("experience", editor.index!)}>
          <Field label="Company / Organization" required><input className="form-control" value={experience.companyName} onChange={(event) => setExperience((currentExp) => ({ ...currentExp, companyName: event.target.value }))} /></Field>
          <Field label="Job Title / Designation" required><input className="form-control" value={experience.jobTitle} onChange={(event) => setExperience((currentExp) => ({ ...currentExp, jobTitle: event.target.value }))} /></Field>
          <SelectField label="Employment Type" value={experience.employmentType} options={employmentTypeOptions} onChange={(value) => setExperience((currentExp) => ({ ...currentExp, employmentType: value }))} />
          <Field label="Joining Date" required><input type="date" className="form-control" value={experience.startDate} onChange={(event) => setExperience((currentExp) => ({ ...currentExp, startDate: event.target.value }))} /></Field>
          <Field label="Relieving Date"><input type="date" className="form-control" value={experience.endDate} disabled={experience.isCurrent} onChange={(event) => setExperience((currentExp) => ({ ...currentExp, endDate: event.target.value }))} /></Field>
          <div className="col-12"><div className="form-check"><input className="form-check-input" type="checkbox" id="isCurrent" checked={experience.isCurrent} onChange={(event) => setExperience((currentExp) => ({ ...currentExp, isCurrent: event.target.checked }))} /><label className="form-check-label" htmlFor="isCurrent">Currently Working Here</label></div></div>
          <Field label="Location" span={12}><input className="form-control" value={experience.location} onChange={(event) => setExperience((currentExp) => ({ ...currentExp, location: event.target.value }))} /></Field>
          <Field label="Skills (comma-separated)" span={12}><input className="form-control" value={experience.skills} onChange={(event) => setExperience((currentExp) => ({ ...currentExp, skills: event.target.value }))} /></Field>
          <Field label="Last CTC / Compensation"><input className="form-control" value={experience.lastCtc} onChange={(event) => setExperience((currentExp) => ({ ...currentExp, lastCtc: event.target.value }))} /></Field>
          <Field label="Reason for Leaving"><input className="form-control" value={experience.reasonForLeaving} onChange={(event) => setExperience((currentExp) => ({ ...currentExp, reasonForLeaving: event.target.value }))} /></Field>
          <Field label="Description / Responsibilities" span={12}><textarea className="form-control" rows={3} value={experience.responsibilities} onChange={(event) => setExperience((currentExp) => ({ ...currentExp, responsibilities: event.target.value }))} /></Field>
        </PortalModal>
      ) : null}

      {editor?.section === "skills" ? (
        <PortalModal title="Skill" open onClose={() => setEditor(null)} onSave={() => { if (!skill.skillName.trim()) { toast.error("Skill name is required."); return; } upsert("skills", editor.index, skill); }} onDelete={editor.index == null ? undefined : () => removeAt("skills", editor.index!)}>
          <Field label="Skill Name" required><input className="form-control" value={skill.skillName} onChange={(event) => setSkill((currentSkill) => ({ ...currentSkill, skillName: event.target.value }))} /></Field>
          <Field label="Category"><input className="form-control" value={skill.skillCategory} onChange={(event) => setSkill((currentSkill) => ({ ...currentSkill, skillCategory: event.target.value }))} /></Field>
          <SelectField label="Level" value={skill.proficiencyLevel} options={skillLevelOptions} onChange={(value) => setSkill((currentSkill) => ({ ...currentSkill, proficiencyLevel: value }))} />
        </PortalModal>
      ) : null}

      {editor?.section === "contacts" ? (
        <PortalModal title="Emergency Contact" open onClose={() => setEditor(null)} onSave={() => { if (!contact.contactName.trim() || !contact.relationship.trim() || !contact.phone.trim()) { toast.error("Name, relationship and phone are required."); return; } upsert("contacts", editor.index, contact); }} onDelete={editor.index == null ? undefined : () => removeAt("contacts", editor.index!)}>
          <Field label="Name" required><input className="form-control" value={contact.contactName} onChange={(event) => setContact((currentContact) => ({ ...currentContact, contactName: event.target.value }))} /></Field>
          <SelectField label="Relationship" required value={contact.relationship} options={familyRelationOptions} onChange={(value) => setContact((currentContact) => ({ ...currentContact, relationship: value }))} />
          <Field label="Phone" required><input className="form-control" value={contact.phone} onChange={(event) => setContact((currentContact) => ({ ...currentContact, phone: event.target.value }))} /></Field>
          <Field label="Email"><input className="form-control" value={contact.email} onChange={(event) => setContact((currentContact) => ({ ...currentContact, email: event.target.value }))} /></Field>
        </PortalModal>
      ) : null}

      {fresherAsk ? (
        <PortalModal title="Are you a Fresher?" open onClose={() => setFresherAsk(false)} onSave={() => { setFresherAsk(false); setField("isFresher", true); const next = PERSONAL_SECTIONS[personalIndex + 1]?.key ?? personalKey; setPersonalKey(next); void persist({ personalSection: next, profile: { isFresher: true } }); }} saveLabel="Yes, I am a Fresher">
          <div className="col-12"><p className="mb-0">No experience details have been entered. Are you a fresher?</p></div>
          <div className="col-12"><button type="button" className="btn btn-outline-secondary" onClick={() => setFresherAsk(false)}>No, Go Back</button></div>
        </PortalModal>
      ) : null}
    </div>
  );
}

function InvalidLink({ reason }: { reason: string }) {
  return (
    <div className="cand-portal">
      <div className="cand-invalid">
        <div>
          <p className="cand-portal__kicker">Candidate onboarding</p>
          <h1>Link unavailable</h1>
          <p className="cand-muted">{reason}</p>
        </div>
      </div>
    </div>
  );
}

export default CandidatePortalPage;

