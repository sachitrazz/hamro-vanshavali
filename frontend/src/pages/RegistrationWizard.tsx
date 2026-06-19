import { useMemo, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";

type UploadedFile = {
  name: string;
  size: number;
  type: string;
  previewUrl: string;
};

type PersonalInfo = {
  firstName: string;
  middleName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string;
  photo: UploadedFile | null;
};

type FamilyInfo = {
  fatherFirstName: string;
  fatherMiddleName: string;
  fatherLastName: string;
  motherFirstName: string;
  motherMiddleName: string;
  motherLastName: string;
  grandfatherFirstName: string;
  grandfatherMiddleName: string;
  grandfatherLastName: string;
};

type LegalDocument = {
  id: number;
  documentType: string;
  documentName: string;
  documentNumber: string;
  issueDistrict: string;
  expiryDate: string;
  registrationNumber: string;
  frontImage: UploadedFile | null;
  backImage: UploadedFile | null;
  scanUpload: UploadedFile | null;
  certificateUpload: UploadedFile | null;
  documentUpload: UploadedFile | null;
};

type AddressInfo = {
  province: string;
  district: string;
  municipality: string;
  wardNumber: string;
  tole: string;
};

type EducationInfo = {
  educationLevel: string;
  degree: string;
  profession: string;
  experience: string;
};

type ContactInfo = {
  mobileNumber: string;
  emailAddress: string;
};

type PanghaitInfo = {
  choice: string; panghait: string; relationship: string; requestedRole: string;
  newName: string; founderName: string; originDistrict: string;
  originProvince: string; description: string; historicalNotes: string;
};

type FormData = {
  personalInfo: PersonalInfo;
  familyInfo: FamilyInfo;
  legalDocuments: LegalDocument[];
  addressInfo: AddressInfo;
  educationInfo: EducationInfo;
  contactInfo: ContactInfo;
  panghaitInfo: PanghaitInfo;
};

type FormSection = keyof FormData;
type FieldErrors = Record<string, string>;

const createDocument = (): LegalDocument => ({
  id: Date.now() + Math.floor(Math.random() * 1000),
  documentType: "",
  documentName: "",
  documentNumber: "",
  issueDistrict: "",
  expiryDate: "",
  registrationNumber: "",
  frontImage: null,
  backImage: null,
  scanUpload: null,
  certificateUpload: null,
  documentUpload: null,
});

const initialFormData: FormData = {
  personalInfo: {
    firstName: "",
    middleName: "",
    lastName: "",
    gender: "",
    dateOfBirth: "",
    photo: null,
  },
  familyInfo: {
    fatherFirstName: "",
    fatherMiddleName: "",
    fatherLastName: "",
    motherFirstName: "",
    motherMiddleName: "",
    motherLastName: "",
    grandfatherFirstName: "",
    grandfatherMiddleName: "",
    grandfatherLastName: "",
  },
  legalDocuments: [createDocument()],
  addressInfo: {
    province: "",
    district: "",
    municipality: "",
    wardNumber: "",
    tole: "",
  },
  educationInfo: {
    educationLevel: "",
    degree: "",
    profession: "",
    experience: "",
  },
  contactInfo: {
    mobileNumber: "",
    emailAddress: "",
  },
  panghaitInfo: { choice: "existing", panghait: "", relationship: "", requestedRole: "User", newName: "", founderName: "", originDistrict: "", originProvince: "", description: "", historicalNotes: "" },
};

const steps = [
  { title: "Personal Information", section: "personalInfo", icon: "user" },
  { title: "Family Information", section: "familyInfo", icon: "family" },
  { title: "Legal Documents", section: "legalDocuments", icon: "document" },
  { title: "Address Information", section: "addressInfo", icon: "map" },
  { title: "Education & Profession", section: "educationInfo", icon: "book" },
  { title: "Contact Information", section: "contactInfo", icon: "phone" },
  { title: "Panghait Information", section: "panghaitInfo", icon: "family" },
  { title: "Review Information", section: "review", icon: "check" },
  { title: "Submit Application", section: "submit", icon: "send" },
] as const;

const requiredFields: Partial<Record<FormSection, string[]>> = {
  personalInfo: ["firstName", "lastName", "gender", "dateOfBirth"],
  familyInfo: [
    "fatherFirstName",
    "fatherLastName",
    "motherFirstName",
    "motherLastName",
    "grandfatherFirstName",
    "grandfatherLastName",
  ],
  addressInfo: ["province", "district", "municipality", "wardNumber", "tole"],
  educationInfo: ["educationLevel", "profession", "experience"],
  contactInfo: ["mobileNumber", "emailAddress"],
  panghaitInfo: ["choice", "relationship", "requestedRole"],
};

const provinces = [
  "Bagmati",
  "Gandaki",
  "Koshi",
  "Lumbini",
  "Madhesh",
  "Karnali",
  "Sudurpaschim",
];

const districtsByProvince: Record<string, string[]> = {
  Bagmati: ["Kathmandu", "Lalitpur", "Bhaktapur", "Chitwan", "Makwanpur"],
  Gandaki: ["Kaski", "Gorkha", "Lamjung", "Tanahu", "Syangja"],
  Koshi: ["Morang", "Jhapa", "Sunsari", "Dhankuta", "Illam"],
  Lumbini: ["Rupandehi", "Kapilvastu", "Dang", "Palpa", "Banke"],
  Madhesh: ["Dhanusha", "Parsa", "Bara", "Siraha", "Sarlahi"],
  Karnali: ["Surkhet", "Jumla", "Dolpa", "Kalikot", "Mugu"],
  Sudurpaschim: ["Kailali", "Kanchanpur", "Dadeldhura", "Baitadi", "Doti"],
};

const municipalitiesByDistrict: Record<string, string[]> = {
  Kathmandu: [
    "Kathmandu Metropolitan City",
    "Kirtipur Municipality",
    "Tokha Municipality",
    "Chandragiri Municipality",
  ],
  Lalitpur: [
    "Lalitpur Metropolitan City",
    "Godawari Municipality",
    "Mahalaxmi Municipality",
  ],
  Bhaktapur: [
    "Bhaktapur Municipality",
    "Madhyapur Thimi Municipality",
    "Suryabinayak Municipality",
  ],
  Chitwan: [
    "Bharatpur Metropolitan City",
    "Ratnanagar Municipality",
    "Khairahani Municipality",
  ],
  Makwanpur: [
    "Hetauda Sub-Metropolitan City",
    "Thaha Municipality",
    "Manahari Rural Municipality",
  ],
};

const municipalityFallbacks = [
  "Metropolitan City",
  "Sub-Metropolitan City",
  "Municipality",
  "Rural Municipality",
];

const educationLevels = [
  "Basic",
  "Secondary",
  "Higher Secondary",
  "Bachelor",
  "Master",
  "PhD",
];

const degreeRequiredLevels = ["Higher Secondary", "Bachelor", "Master", "PhD"];
const legalDocumentTypes = [
  "Citizenship",
  "Passport",
  "National ID",
  "Voter ID",
  "Birth Certificate",
  "Driving License",
  "Other",
];

const labels: Record<string, string> = {
  firstName: "First Name",
  middleName: "Middle Name",
  lastName: "Last Name",
  gender: "Gender",
  dateOfBirth: "Date of Birth",
  photo: "Profile Photo",
  fatherFirstName: "Father First Name",
  fatherMiddleName: "Father Middle Name",
  fatherLastName: "Father Last Name",
  motherFirstName: "Mother First Name",
  motherMiddleName: "Mother Middle Name",
  motherLastName: "Mother Last Name",
  grandfatherFirstName: "Grandfather First Name",
  grandfatherMiddleName: "Grandfather Middle Name",
  grandfatherLastName: "Grandfather Last Name",
  province: "Province",
  district: "District",
  municipality: "Municipality",
  wardNumber: "Ward Number",
  tole: "Tole",
  educationLevel: "Education Level",
  degree: "Degree",
  profession: "Profession",
  experience: "Experience",
  mobileNumber: "Mobile Number",
  emailAddress: "Email Address",
  choice: "Panghait choice",
  relationship: "Relationship to founder",
  requestedRole: "Requested role",
};

function RegistrationWizard() {
  const [currentStep, setCurrentStep] = useState(0);
  const [highestVisitedStep, setHighestVisitedStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState(0);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [declarationChecked, setDeclarationChecked] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showSubmittedFeedback, setShowSubmittedFeedback] = useState(false);

  const sectionErrors = useMemo(() => validateForm(formData), [formData]);
  const currentSection = steps[currentStep].section;
  const currentErrors =
    currentSection in sectionErrors
      ? sectionErrors[currentSection as FormSection]
      : {};
  const allSectionsValid = Object.values(sectionErrors).every(
    (errors) => Object.keys(errors).length === 0,
  );
  const currentStepValid =
    currentSection === "submit" ||
    currentSection === "review" ||
    Object.keys(currentErrors).length === 0;
  const progressPercent = Math.min(
    100,
    Math.round((completedSteps / (steps.length - 1)) * 100),
  );

  const updateSection = <T extends Exclude<FormSection, "legalDocuments">>(
    section: T,
    updates: Partial<FormData[T]>,
  ) => {
    setFormData((current) => ({
      ...current,
      [section]: {
        ...current[section],
        ...updates,
      },
    }));
  };

  const updateDocument = (
    documentId: number,
    updates: Partial<LegalDocument>,
  ) => {
    setFormData((current) => ({
      ...current,
      legalDocuments: current.legalDocuments.map((document) =>
        document.id === documentId
          ? {
              ...document,
              ...updates,
            }
          : document,
      ),
    }));
  };

  const addDocument = () => {
    setFormData((current) => ({
      ...current,
      legalDocuments: [...current.legalDocuments, createDocument()],
    }));
  };

  const removeDocument = (documentId: number) => {
    setFormData((current) => ({
      ...current,
      legalDocuments:
        current.legalDocuments.length === 1
          ? current.legalDocuments
          : current.legalDocuments.filter((document) => document.id !== documentId),
    }));
  };

  const goToStep = (stepIndex: number) => {
    if (stepIndex <= highestVisitedStep) {
      setCurrentStep(stepIndex);
    }
  };

  const markCompletedAndVisit = (nextStep: number) => {
    setCompletedSteps((current) => Math.max(current, currentStep + 1));
    setHighestVisitedStep((current) => Math.max(current, nextStep));
    setCurrentStep(nextStep);
  };

  const goNext = () => {
    if (!currentStepValid) {
      return;
    }

    markCompletedAndVisit(Math.min(currentStep + 1, steps.length - 1));
  };

  const goPrevious = () => {
    setCurrentStep((step) => Math.max(step - 1, 0));
  };

  const submitApplication = () => {
    if (!declarationChecked || submitted || !allSectionsValid) {
      return;
    }

    setSubmitted(true);
    setShowSubmittedFeedback(true);
    setCompletedSteps(steps.length - 1);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,#ecfdf5,transparent_34%),linear-gradient(135deg,#f8fafc_0%,#eef7f1_48%,#ffffff_100%)] text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
        <Header submitted={submitted} />

        <section className="mt-6 grid flex-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="rounded-3xl border border-emerald-100 bg-white/85 p-5 shadow-xl shadow-emerald-950/5 backdrop-blur">
            <div className="mb-5">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-700">
                Step {currentStep + 1} of {steps.length}
              </p>
              <div className="mt-3 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-950">
                    {steps[currentStep].title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {completedSteps} completed steps
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
                  {progressPercent}%
                </span>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              {steps.map((step, index) => {
                const isComplete = index < completedSteps;
                const isActive = index === currentStep;
                const isLocked = index > highestVisitedStep;

                return (
                  <button
                    key={step.title}
                    type="button"
                    disabled={isLocked}
                    onClick={() => goToStep(index)}
                    className={`group flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-left transition ${
                      isActive
                        ? "border-emerald-500 bg-emerald-50 shadow-sm"
                        : isComplete
                          ? "border-emerald-100 bg-white hover:border-emerald-300 hover:bg-emerald-50/60"
                          : "border-slate-100 bg-white/70"
                    } ${isLocked ? "cursor-not-allowed opacity-45" : ""}`}
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${
                        isActive || isComplete
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <StepIcon name={step.icon} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">
                        {step.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {isComplete
                          ? "Completed"
                          : isLocked
                            ? "Locked"
                            : "Available"}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          <form
            onSubmit={handleSubmit}
            className="overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-2xl shadow-emerald-950/10"
          >
            <div className="border-b border-slate-100 bg-white px-5 py-4 sm:px-8">
              <p className="text-sm font-medium text-slate-500">
                Enter each family member detail carefully. Values stay saved as
                you move between sections.
              </p>
              {showSubmittedFeedback && (
                <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">
                  Your family record has been successfully submitted and is
                  awaiting administrator verification.
                </p>
              )}
            </div>

            <div
              key={currentStep}
              className="animate-[fadeSlide_360ms_ease-out] px-5 py-6 sm:px-8 sm:py-8"
            >
              {currentStep === 0 && (
                <PersonalStep
                  data={formData.personalInfo}
                  errors={currentErrors}
                  onChange={(updates) => updateSection("personalInfo", updates)}
                />
              )}
              {currentStep === 1 && (
                <FamilyStep
                  data={formData.familyInfo}
                  errors={currentErrors}
                  onChange={(updates) => updateSection("familyInfo", updates)}
                />
              )}
              {currentStep === 2 && (
                <LegalDocumentsStep
                  documents={formData.legalDocuments}
                  errors={currentErrors}
                  onAdd={addDocument}
                  onRemove={removeDocument}
                  onUpdate={updateDocument}
                />
              )}
              {currentStep === 3 && (
                <AddressStep
                  data={formData.addressInfo}
                  errors={currentErrors}
                  onChange={(updates) => updateSection("addressInfo", updates)}
                />
              )}
              {currentStep === 4 && (
                <EducationStep
                  data={formData.educationInfo}
                  errors={currentErrors}
                  onChange={(updates) => updateSection("educationInfo", updates)}
                />
              )}
              {currentStep === 5 && (
                <ContactStep
                  data={formData.contactInfo}
                  errors={currentErrors}
                  onChange={(updates) => updateSection("contactInfo", updates)}
                />
              )}
              {currentStep === 6 && (
                <PanghaitStep data={formData.panghaitInfo} errors={currentErrors} onChange={(updates) => updateSection("panghaitInfo", updates)} />
              )}
              {currentStep === 7 && (
                <ReviewStep formData={formData} onEdit={goToStep} />
              )}
              {currentStep === 8 && (
                <SubmitStep
                  checked={declarationChecked}
                  submitted={submitted}
                  allSectionsValid={allSectionsValid}
                  onCheckedChange={setDeclarationChecked}
                />
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <button
                type="button"
                onClick={goPrevious}
                disabled={currentStep === 0}
                className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
                {!currentStepValid && (
                  <p className="text-sm font-medium text-red-600">
                    Please fix the highlighted fields.
                  </p>
                )}
                {currentStep === 8 ? (
                  <button
                    type="button"
                    onClick={submitApplication}
                    disabled={!declarationChecked || submitted || !allSectionsValid}
                    className="rounded-2xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                  >
                    {submitted
                      ? "Application Already Submitted"
                      : "Submit Application"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={!currentStepValid}
                    className="rounded-2xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                  >
                    Next
                  </button>
                )}
              </div>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

function Header({ submitted }: { submitted: boolean }) {
  return (
    <header className="rounded-3xl border border-emerald-100 bg-white/90 px-5 py-5 shadow-xl shadow-emerald-950/5 backdrop-blur sm:px-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-3xl border border-emerald-100 bg-emerald-50 shadow-inner sm:size-20">
            <img
              src="/logo_tree.png"
              alt="Hamro Vansavali tree logo"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-emerald-700">
              Family Heredity Record System
            </p>
            <h1 className="mt-1 text-3xl font-black text-slate-950 sm:text-4xl">
              Hamro Vansavali
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-500 sm:text-base">
              Preserving Our Roots, Connecting Generations
            </p>
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span className="font-bold">
            {submitted ? "Submitted" : "Draft auto-saved"}
          </span>
          {submitted && (
            <span className="block text-emerald-700">
              Awaiting administrator verification
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

function PersonalStep({
  data,
  errors,
  onChange,
}: {
  data: PersonalInfo;
  errors: FieldErrors;
  onChange: (updates: Partial<PersonalInfo>) => void;
}) {
  return (
    <StepShell
      title="Personal Information"
      description="Start with the identity details used to create the family record."
    >
      <FieldGrid>
        <TextInput
          label="First Name"
          value={data.firstName}
          error={errors.firstName}
          onChange={(value) => onChange({ firstName: value })}
        />
        <TextInput
          label="Middle Name"
          value={data.middleName}
          onChange={(value) => onChange({ middleName: value })}
        />
        <TextInput
          label="Last Name"
          value={data.lastName}
          error={errors.lastName}
          onChange={(value) => onChange({ lastName: value })}
        />
        <SelectInput
          label="Gender"
          value={data.gender}
          placeholder="Select gender"
          options={["Male", "Female", "Other", "Prefer not to say"]}
          error={errors.gender}
          onChange={(value) => onChange({ gender: value })}
        />
        <TextInput
          label="Date of Birth"
          type="date"
          value={data.dateOfBirth}
          error={errors.dateOfBirth}
          onChange={(value) => onChange({ dateOfBirth: value })}
        />
        <FileUploadCard
          label="Profile Photo"
          value={data.photo}
          accept="image/*"
          helper="Upload Image"
          onChange={(file) => onChange({ photo: file })}
        />
      </FieldGrid>
    </StepShell>
  );
}

function FamilyStep({
  data,
  errors,
  onChange,
}: {
  data: FamilyInfo;
  errors: FieldErrors;
  onChange: (updates: Partial<FamilyInfo>) => void;
}) {
  return (
    <StepShell
      title="Family Information"
      description="Record parent and grandparent names to connect generations."
    >
      <div className="space-y-6">
        <FormGroup title="Father Details">
          <FieldGrid>
            <TextInput
              label="Father First Name"
              value={data.fatherFirstName}
              error={errors.fatherFirstName}
              onChange={(value) => onChange({ fatherFirstName: value })}
            />
            <TextInput
              label="Father Middle Name"
              value={data.fatherMiddleName}
              onChange={(value) => onChange({ fatherMiddleName: value })}
            />
            <TextInput
              label="Father Last Name"
              value={data.fatherLastName}
              error={errors.fatherLastName}
              onChange={(value) => onChange({ fatherLastName: value })}
            />
          </FieldGrid>
        </FormGroup>

        <FormGroup title="Mother Details">
          <FieldGrid>
            <TextInput
              label="Mother First Name"
              value={data.motherFirstName}
              error={errors.motherFirstName}
              onChange={(value) => onChange({ motherFirstName: value })}
            />
            <TextInput
              label="Mother Middle Name"
              value={data.motherMiddleName}
              onChange={(value) => onChange({ motherMiddleName: value })}
            />
            <TextInput
              label="Mother Last Name"
              value={data.motherLastName}
              error={errors.motherLastName}
              onChange={(value) => onChange({ motherLastName: value })}
            />
          </FieldGrid>
        </FormGroup>

        <FormGroup title="Grandfather Details">
          <FieldGrid>
            <TextInput
              label="Grandfather First Name"
              value={data.grandfatherFirstName}
              error={errors.grandfatherFirstName}
              onChange={(value) => onChange({ grandfatherFirstName: value })}
            />
            <TextInput
              label="Grandfather Middle Name"
              value={data.grandfatherMiddleName}
              onChange={(value) => onChange({ grandfatherMiddleName: value })}
            />
            <TextInput
              label="Grandfather Last Name"
              value={data.grandfatherLastName}
              error={errors.grandfatherLastName}
              onChange={(value) => onChange({ grandfatherLastName: value })}
            />
          </FieldGrid>
        </FormGroup>
      </div>
    </StepShell>
  );
}

function LegalDocumentsStep({
  documents,
  errors,
  onAdd,
  onRemove,
  onUpdate,
}: {
  documents: LegalDocument[];
  errors: FieldErrors;
  onAdd: () => void;
  onRemove: (documentId: number) => void;
  onUpdate: (documentId: number, updates: Partial<LegalDocument>) => void;
}) {
  return (
    <StepShell
      title="Legal Documents"
      description="Add one or more legal documents for administrator verification."
    >
      <div className="space-y-5">
        {documents.map((document, index) => (
          <article
            key={document.id}
            className="rounded-3xl border border-slate-100 bg-slate-50/70 p-5 shadow-sm"
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-base font-black text-slate-950">
                Document {index + 1}
              </h3>
              <button
                type="button"
                onClick={() => onRemove(document.id)}
                disabled={documents.length === 1}
                className="rounded-full border border-red-100 bg-white px-3 py-1 text-xs font-bold text-red-600 transition hover:border-red-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Remove
              </button>
            </div>

            <FieldGrid>
              <SelectInput
                label="Document Type"
                value={document.documentType}
                placeholder="Select document type"
                options={legalDocumentTypes}
                error={errors[`document-${index}-documentType`]}
                onChange={(value) =>
                  onUpdate(document.id, resetDocumentByType(document, value))
                }
              />
              {renderDocumentFields(document, index, errors, onUpdate)}
            </FieldGrid>
          </article>
        ))}

        <button
          type="button"
          onClick={onAdd}
          className="rounded-2xl border border-emerald-200 bg-white px-5 py-3 text-sm font-black text-emerald-800 shadow-sm transition hover:border-emerald-500 hover:bg-emerald-50"
        >
          Add Another Document
        </button>
      </div>
    </StepShell>
  );
}

function renderDocumentFields(
  document: LegalDocument,
  index: number,
  errors: FieldErrors,
  onUpdate: (documentId: number, updates: Partial<LegalDocument>) => void,
) {
  const errorKey = (field: string) => errors[`document-${index}-${field}`];

  if (document.documentType === "Citizenship") {
    return (
      <>
        <TextInput
          label="Citizenship Number"
          value={document.documentNumber}
          error={errorKey("documentNumber")}
          onChange={(value) => onUpdate(document.id, { documentNumber: value })}
        />
        <TextInput
          label="Citizenship Issue District"
          value={document.issueDistrict}
          error={errorKey("issueDistrict")}
          onChange={(value) => onUpdate(document.id, { issueDistrict: value })}
        />
        <FileUploadCard
          label="Citizenship Front Image"
          value={document.frontImage}
          accept="image/*"
          helper="Upload front image"
          error={errorKey("frontImage")}
          onChange={(file) => onUpdate(document.id, { frontImage: file })}
        />
        <FileUploadCard
          label="Citizenship Back Image"
          value={document.backImage}
          accept="image/*"
          helper="Upload back image"
          error={errorKey("backImage")}
          onChange={(file) => onUpdate(document.id, { backImage: file })}
        />
      </>
    );
  }

  if (document.documentType === "Passport") {
    return (
      <>
        <TextInput
          label="Passport Number"
          value={document.documentNumber}
          error={errorKey("documentNumber")}
          onChange={(value) => onUpdate(document.id, { documentNumber: value })}
        />
        <TextInput
          label="Passport Expiry Date"
          type="date"
          value={document.expiryDate}
          error={errorKey("expiryDate")}
          onChange={(value) => onUpdate(document.id, { expiryDate: value })}
        />
        <FileUploadCard
          label="Passport Scan Upload"
          value={document.scanUpload}
          accept="image/*,.pdf"
          helper="Upload passport scan"
          error={errorKey("scanUpload")}
          onChange={(file) => onUpdate(document.id, { scanUpload: file })}
        />
      </>
    );
  }

  if (document.documentType === "Birth Certificate") {
    return (
      <>
        <TextInput
          label="Registration Number"
          value={document.registrationNumber}
          error={errorKey("registrationNumber")}
          onChange={(value) =>
            onUpdate(document.id, { registrationNumber: value })
          }
        />
        <FileUploadCard
          label="Certificate Upload"
          value={document.certificateUpload}
          accept="image/*,.pdf"
          helper="Upload certificate"
          error={errorKey("certificateUpload")}
          onChange={(file) => onUpdate(document.id, { certificateUpload: file })}
        />
      </>
    );
  }

  if (document.documentType === "Other") {
    return (
      <>
        <TextInput
          label="Document Name"
          value={document.documentName}
          error={errorKey("documentName")}
          onChange={(value) => onUpdate(document.id, { documentName: value })}
        />
        <TextInput
          label="Document Number"
          value={document.documentNumber}
          error={errorKey("documentNumber")}
          onChange={(value) => onUpdate(document.id, { documentNumber: value })}
        />
        <FileUploadCard
          label="Document Upload"
          value={document.documentUpload}
          accept="image/*,.pdf"
          helper="Upload document"
          error={errorKey("documentUpload")}
          onChange={(file) => onUpdate(document.id, { documentUpload: file })}
        />
      </>
    );
  }

  if (["National ID", "Voter ID", "Driving License"].includes(document.documentType)) {
    return (
      <>
        <TextInput
          label={`${document.documentType} Number`}
          value={document.documentNumber}
          error={errorKey("documentNumber")}
          onChange={(value) => onUpdate(document.id, { documentNumber: value })}
        />
        <FileUploadCard
          label={`${document.documentType} Upload`}
          value={document.documentUpload}
          accept="image/*,.pdf"
          helper="Upload document"
          error={errorKey("documentUpload")}
          onChange={(file) => onUpdate(document.id, { documentUpload: file })}
        />
      </>
    );
  }

  return null;
}

function AddressStep({
  data,
  errors,
  onChange,
}: {
  data: AddressInfo;
  errors: FieldErrors;
  onChange: (updates: Partial<AddressInfo>) => void;
}) {
  const districts = data.province ? districtsByProvince[data.province] : [];
  const municipalities = data.district
    ? municipalitiesByDistrict[data.district] ?? municipalityFallbacks
    : [];

  return (
    <StepShell
      title="Address Information"
      description="Add the permanent address associated with this family record."
    >
      <FieldGrid>
        <SelectInput
          label="Province"
          value={data.province}
          placeholder="Select province"
          options={provinces}
          error={errors.province}
          onChange={(value) =>
            onChange({ province: value, district: "", municipality: "" })
          }
        />
        <SelectInput
          label="District"
          value={data.district}
          placeholder="Select district"
          options={districts}
          error={errors.district}
          disabled={!data.province}
          onChange={(value) => onChange({ district: value, municipality: "" })}
        />
        <SelectInput
          label="Municipality"
          value={data.municipality}
          placeholder="Select municipality"
          options={municipalities}
          error={errors.municipality}
          disabled={!data.district}
          onChange={(value) => onChange({ municipality: value })}
        />
        <TextInput
          label="Ward Number"
          type="number"
          value={data.wardNumber}
          error={errors.wardNumber}
          onChange={(value) => onChange({ wardNumber: value })}
        />
        <TextInput
          label="Tole"
          value={data.tole}
          error={errors.tole}
          onChange={(value) => onChange({ tole: value })}
        />
      </FieldGrid>
    </StepShell>
  );
}

function EducationStep({
  data,
  errors,
  onChange,
}: {
  data: EducationInfo;
  errors: FieldErrors;
  onChange: (updates: Partial<EducationInfo>) => void;
}) {
  const showDegree = degreeRequiredLevels.includes(data.educationLevel);

  return (
    <StepShell
      title="Education & Profession"
      description="Capture education and work details for future family records."
    >
      <FieldGrid>
        <SelectInput
          label="Education Level"
          value={data.educationLevel}
          placeholder="Select education level"
          options={educationLevels}
          error={errors.educationLevel}
          onChange={(value) =>
            onChange({
              educationLevel: value,
              degree: degreeRequiredLevels.includes(value) ? data.degree : "",
            })
          }
        />
        {showDegree && (
          <TextInput
            label="Degree"
            value={data.degree}
            error={errors.degree}
            onChange={(value) => onChange({ degree: value })}
          />
        )}
        <TextInput
          label="Profession"
          value={data.profession}
          error={errors.profession}
          onChange={(value) => onChange({ profession: value })}
        />
        <TextInput
          label="Experience"
          value={data.experience}
          error={errors.experience}
          onChange={(value) => onChange({ experience: value })}
        />
      </FieldGrid>
    </StepShell>
  );
}

function ContactStep({
  data,
  errors,
  onChange,
}: {
  data: ContactInfo;
  errors: FieldErrors;
  onChange: (updates: Partial<ContactInfo>) => void;
}) {
  return (
    <StepShell
      title="Contact Information"
      description="Provide contact details for verification and administrator follow-up."
    >
      <FieldGrid>
        <TextInput
          label="Mobile Number"
          type="tel"
          value={data.mobileNumber}
          error={errors.mobileNumber}
          onChange={(value) => onChange({ mobileNumber: value })}
        />
        <TextInput
          label="Email Address"
          type="email"
          value={data.emailAddress}
          error={errors.emailAddress}
          onChange={(value) => onChange({ emailAddress: value })}
        />
      </FieldGrid>
    </StepShell>
  );
}

function PanghaitStep({ data, errors, onChange }: { data: PanghaitInfo; errors: FieldErrors; onChange: (updates: Partial<PanghaitInfo>) => void }) {
  return <StepShell title="Panghait Information" description="Choose the lineage this account belongs to and the level of access being requested.">
    <div className="space-y-6"><div className="grid gap-3 sm:grid-cols-2">{[["existing","Select existing Panghait"],["new","Request new Panghait"]].map(([value,label])=><button key={value} type="button" onClick={()=>onChange({choice:value})} className={`rounded-2xl border p-4 text-left font-bold ${data.choice===value?'border-emerald-600 bg-emerald-50 text-emerald-800':'border-slate-200'}`}>{label}</button>)}</div>
    {data.choice === "existing" ? <SelectInput label="Panghait" value={data.panghait} placeholder="Select your Panghait" options={["Bahiraraksu","Raut","Sharma","Shrestha"]} error={errors.panghait} onChange={(panghait)=>onChange({panghait})}/>
    : <div className="rounded-3xl border border-amber-200 bg-amber-50/60 p-5"><p className="mb-4 text-sm font-bold text-amber-900">New Panghaits remain pending until a Super Admin approves them.</p><FieldGrid><TextInput label="Panghait Name" value={data.newName} error={errors.newName} onChange={newName=>onChange({newName})}/><TextInput label="Founder Name" value={data.founderName} error={errors.founderName} onChange={founderName=>onChange({founderName})}/><SelectInput label="Origin Province" value={data.originProvince} placeholder="Select province" options={provinces} error={errors.originProvince} onChange={originProvince=>onChange({originProvince})}/><TextInput label="Origin District" value={data.originDistrict} error={errors.originDistrict} onChange={originDistrict=>onChange({originDistrict})}/><TextInput label="Description" value={data.description} onChange={description=>onChange({description})}/><TextInput label="Historical Notes" value={data.historicalNotes} onChange={historicalNotes=>onChange({historicalNotes})}/></FieldGrid></div>}
    <FieldGrid><SelectInput label="Relationship to Founder" value={data.relationship} placeholder="Select relationship" options={["Son","Grandson","Great Grandson","Descendant","Other"]} error={errors.relationship} onChange={relationship=>onChange({relationship})}/><SelectInput label="Requested Role" value={data.requestedRole} placeholder="Select role" options={["User","Admin","Super Admin"]} error={errors.requestedRole} onChange={requestedRole=>onChange({requestedRole})}/></FieldGrid>
    <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">{data.requestedRole === "User" ? "A Panghait Admin or Super Admin may approve this request." : "Admin and Super Admin roles require Super Admin approval."}</p></div>
  </StepShell>
}

function SubmitStep({
  checked,
  submitted,
  allSectionsValid,
  onCheckedChange,
}: {
  checked: boolean;
  submitted: boolean;
  allSectionsValid: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <StepShell
      title="Submit Application"
      description="Confirm the declaration before submitting this application."
    >
      <div className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-6">
        {submitted ? (
          <div className="space-y-3 rounded-2xl bg-white px-4 py-4">
            <p className="text-sm font-bold text-emerald-800">
              Your family record has been successfully submitted and is awaiting
              administrator verification.
            </p>
            <p className="text-sm font-black text-amber-700">
              Awaiting Administrator Verification
            </p>
            <p className="text-sm font-semibold text-slate-500">
              Application Already Submitted
            </p>
          </div>
        ) : (
          <>
            <label className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm">
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) => onCheckedChange(event.target.checked)}
                className="mt-1 size-5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-500"
              />
              <span className="text-sm font-semibold leading-6 text-slate-700">
                I certify that all information provided is true and accurate.
              </span>
            </label>
            {!allSectionsValid && (
              <p className="mt-4 text-sm font-semibold text-red-600">
                Complete all previous required fields before submitting.
              </p>
            )}
          </>
        )}
      </div>
    </StepShell>
  );
}

function ReviewStep({
  formData,
  onEdit,
}: {
  formData: FormData;
  onEdit: (stepIndex: number) => void;
}) {
  const cards = [
    { title: "Personal Information", data: formData.personalInfo, stepIndex: 0 },
    { title: "Family Information", data: formData.familyInfo, stepIndex: 1 },
    { title: "Address Information", data: formData.addressInfo, stepIndex: 3 },
    {
      title: "Education & Profession",
      data: formData.educationInfo,
      stepIndex: 4,
    },
    { title: "Contact Information", data: formData.contactInfo, stepIndex: 5 },
    { title: "Panghait Information", data: formData.panghaitInfo, stepIndex: 6 },
  ];

  return (
    <StepShell
      title="Review Information"
      description="Confirm the information below before proceeding to final submission."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        {cards.map((card) => (
          <ReviewCard
            key={card.title}
            title={card.title}
            data={card.data}
            onEdit={() => onEdit(card.stepIndex)}
          />
        ))}
      </div>

      <article className="mt-4 rounded-3xl border border-slate-100 bg-slate-50/70 p-5 shadow-sm">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h3 className="text-base font-bold text-slate-950">Legal Documents</h3>
          <button
            type="button"
            onClick={() => onEdit(2)}
            className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-bold text-emerald-700 transition hover:border-emerald-500 hover:bg-emerald-50"
          >
            Edit
          </button>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {formData.legalDocuments.map((document, index) => (
            <div key={document.id} className="rounded-2xl bg-white p-4">
              <p className="text-sm font-black text-slate-900">
                Document {index + 1}: {document.documentType || "Not provided"}
              </p>
              <dl className="mt-3 grid gap-3">
                {documentSummary(document).map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      {label}
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-800">
                      {value || "Not provided"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </article>
    </StepShell>
  );
}

function ReviewCard({
  title,
  data,
  onEdit,
}: {
  title: string;
  data: Record<string, string | UploadedFile | null>;
  onEdit: () => void;
}) {
  return (
    <article className="rounded-3xl border border-slate-100 bg-slate-50/70 p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h3 className="text-base font-bold text-slate-950">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-bold text-emerald-700 transition hover:border-emerald-500 hover:bg-emerald-50"
        >
          Edit
        </button>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {Object.entries(data).map(([key, value]) => (
          <div key={key} className="rounded-2xl bg-white px-4 py-3">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {labels[key]}
            </dt>
            <dd className="mt-1 break-words text-sm font-semibold text-slate-800">
              {formatValue(value)}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

function StepShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="mb-6">
        <h2 className="text-2xl font-black text-slate-950">{title}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

function FieldGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-5 md:grid-cols-2">{children}</div>;
}

function FormGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-slate-100 bg-slate-50/60 p-5">
      <h3 className="mb-4 text-sm font-black uppercase tracking-[0.14em] text-emerald-700">
        {title}
      </h3>
      {children}
    </section>
  );
}

function TextInput({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  error?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-slate-700">
        {label}
      </span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={`w-full rounded-2xl border bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
          error
            ? "border-red-300 focus:border-red-400 focus:ring-red-100"
            : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
        }`}
      />
      {error && <p className="mt-2 text-xs font-semibold text-red-600">{error}</p>}
    </label>
  );
}

function SelectInput({
  label,
  value,
  onChange,
  options,
  placeholder,
  error,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-slate-700">
        {label}
      </span>
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={`w-full rounded-2xl border bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:ring-4 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${
          error
            ? "border-red-300 focus:border-red-400 focus:ring-red-100"
            : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
        }`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {error && <p className="mt-2 text-xs font-semibold text-red-600">{error}</p>}
    </label>
  );
}

function FileUploadCard({
  label,
  value,
  accept,
  helper,
  error,
  onChange,
}: {
  label: string;
  value: UploadedFile | null;
  accept: string;
  helper: string;
  error?: string;
  onChange: (file: UploadedFile | null) => void;
}) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      onChange(null);
      return;
    }

    onChange({
      name: file.name,
      size: file.size,
      type: file.type || "Unknown type",
      previewUrl: URL.createObjectURL(file),
    });
  };

  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-slate-700">
        {label}
      </span>
      <div
        className={`rounded-3xl border border-dashed p-4 transition ${
          error
            ? "border-red-300 bg-red-50"
            : "border-emerald-200 bg-emerald-50/50 hover:border-emerald-400 hover:bg-emerald-50"
        }`}
      >
        <input
          type="file"
          accept={accept}
          onChange={handleChange}
          className="sr-only"
        />
        <span className="inline-flex rounded-full bg-emerald-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800">
          {helper}
        </span>
        {value ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-[120px_minmax(0,1fr)]">
            {value.type.startsWith("image/") ? (
              <img
                src={value.previewUrl}
                alt={value.name}
                className="aspect-square w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-white text-xs font-bold text-slate-500">
                Preview not available
              </div>
            )}
            <div className="min-w-0 rounded-2xl bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                Selected
              </p>
              <p className="mt-1 break-words text-sm font-black text-slate-900">
                {value.name}
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-500">
                {formatFileSize(value.size)}
              </p>
              <p className="mt-1 break-words text-xs font-semibold text-slate-400">
                {value.type}
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-xs font-medium text-slate-500">
            No file selected.
          </p>
        )}
      </div>
      {error && <p className="mt-2 text-xs font-semibold text-red-600">{error}</p>}
    </label>
  );
}

function StepIcon({ name }: { name: string }) {
  const common = "h-5 w-5";

  if (name === "user") {
    return (
      <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7 8a7 7 0 0 0-14 0"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === "family") {
    return (
      <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20a5 5 0 0 1 10 0m-2-2a5 5 0 0 1 10 0"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === "map") {
    return (
      <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "book") {
    return (
      <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5 4h6a4 4 0 0 1 4 4v14a4 4 0 0 0-4-4H5V4Zm10 4a4 4 0 0 1 4-4h1v14h-5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "phone") {
    return (
      <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M7 4h10a2 2 0 0 1 2 2v16H5V6a2 2 0 0 1 2-2Zm2 14h6"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === "document") {
    return (
      <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M7 3h7l4 4v14H7V3Zm7 0v5h4M9 12h6M9 16h6"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "send") {
    return (
      <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="m4 12 16-8-6 16-3-7-7-1Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="m5 12 4 4L19 6"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function validateForm(formData: FormData): Record<FormSection, FieldErrors> {
  const errors = {
    personalInfo: {},
    familyInfo: {},
    legalDocuments: {},
    addressInfo: {},
    educationInfo: {},
    contactInfo: {},
    panghaitInfo: {},
  } as Record<FormSection, FieldErrors>;

  (Object.keys(requiredFields) as FormSection[]).forEach((section) => {
    requiredFields[section]?.forEach((field) => {
      const value = String(
        formData[section][field as keyof FormData[typeof section]] ?? "",
      ).trim();

      if (!value) {
        errors[section][field] = `${labels[field]} is required.`;
      }
    });
  });

  if (formData.panghaitInfo.choice === "existing" && !formData.panghaitInfo.panghait) errors.panghaitInfo.panghait = "Panghait is required.";
  if (formData.panghaitInfo.choice === "new") {
    (["newName","founderName","originDistrict","originProvince"] as const).forEach(field => {
      if (!formData.panghaitInfo[field].trim()) errors.panghaitInfo[field] = `${field.replace(/([A-Z])/g, " $1")} is required.`;
    });
  }

  if (
    degreeRequiredLevels.includes(formData.educationInfo.educationLevel) &&
    !formData.educationInfo.degree.trim()
  ) {
    errors.educationInfo.degree = "Degree is required for this education level.";
  }

  formData.legalDocuments.forEach((document, index) => {
    const addError = (field: string, message: string) => {
      errors.legalDocuments[`document-${index}-${field}`] = message;
    };

    if (!document.documentType) {
      addError("documentType", "Document type is required.");
      return;
    }

    if (document.documentType === "Citizenship") {
      if (!document.documentNumber.trim()) {
        addError("documentNumber", "Citizenship number is required.");
      }
      if (!document.issueDistrict.trim()) {
        addError("issueDistrict", "Citizenship issue district is required.");
      }
      if (!document.frontImage) {
        addError("frontImage", "Citizenship front image is required.");
      }
      if (!document.backImage) {
        addError("backImage", "Citizenship back image is required.");
      }
    }

    if (document.documentType === "Passport") {
      if (!document.documentNumber.trim()) {
        addError("documentNumber", "Passport number is required.");
      }
      if (!document.expiryDate.trim()) {
        addError("expiryDate", "Passport expiry date is required.");
      }
      if (!document.scanUpload) {
        addError("scanUpload", "Passport scan is required.");
      }
    }

    if (document.documentType === "Birth Certificate") {
      if (!document.registrationNumber.trim()) {
        addError("registrationNumber", "Registration number is required.");
      }
      if (!document.certificateUpload) {
        addError("certificateUpload", "Certificate upload is required.");
      }
    }

    if (document.documentType === "Other") {
      if (!document.documentName.trim()) {
        addError("documentName", "Document name is required.");
      }
      if (!document.documentNumber.trim()) {
        addError("documentNumber", "Document number is required.");
      }
      if (!document.documentUpload) {
        addError("documentUpload", "Document upload is required.");
      }
    }

    if (["National ID", "Voter ID", "Driving License"].includes(document.documentType)) {
      if (!document.documentNumber.trim()) {
        addError("documentNumber", `${document.documentType} number is required.`);
      }
      if (!document.documentUpload) {
        addError("documentUpload", `${document.documentType} upload is required.`);
      }
    }
  });

  if (
    formData.contactInfo.emailAddress &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contactInfo.emailAddress)
  ) {
    errors.contactInfo.emailAddress = "Enter a valid email address.";
  }

  if (
    formData.contactInfo.mobileNumber &&
    !/^(?:\+977[-\s]?)?(?:97|98)\d{8}$/.test(
      formData.contactInfo.mobileNumber.replace(/\s/g, ""),
    )
  ) {
    errors.contactInfo.mobileNumber = "Enter a valid Nepali mobile number.";
  }

  return errors;
}

function resetDocumentByType(
  document: LegalDocument,
  documentType: string,
): Partial<LegalDocument> {
  return {
    ...document,
    documentType,
    documentName: "",
    documentNumber: "",
    issueDistrict: "",
    expiryDate: "",
    registrationNumber: "",
    frontImage: null,
    backImage: null,
    scanUpload: null,
    certificateUpload: null,
    documentUpload: null,
  };
}

function formatFileSize(size: number) {
  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function formatValue(value: string | UploadedFile | null) {
  if (!value) {
    return "Not provided";
  }

  if (typeof value === "string") {
    return value || "Not provided";
  }

  return `${value.name} (${formatFileSize(value.size)}, ${value.type})`;
}

function documentSummary(document: LegalDocument): [string, string][] {
  const files = [
    ["Front Image", document.frontImage],
    ["Back Image", document.backImage],
    ["Scan Upload", document.scanUpload],
    ["Certificate Upload", document.certificateUpload],
    ["Document Upload", document.documentUpload],
  ]
    .filter(([, file]) => Boolean(file))
    .map(([label, file]) => [
      label as string,
      formatValue(file as UploadedFile),
    ] as [string, string]);

  return [
    ["Document Name", document.documentName],
    ["Document Number", document.documentNumber],
    ["Issue District", document.issueDistrict],
    ["Expiry Date", document.expiryDate],
    ["Registration Number", document.registrationNumber],
    ...files,
  ];
}

export default RegistrationWizard;
