import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ApiDocument, ApiUser } from '../api/dietitian';

export type UploadedDoc = {
  /** set once the server has it */
  id?: string;
  /** server review status: pending / verified / rejected */
  status?: string;
  uri: string;
  name: string;
  /** bytes */
  size: number;
  type: string | null;
};

export type DocKey = 'certificate' | 'identity';

export type Registration = {
  contact: string;
  documents: Partial<Record<DocKey, UploadedDoc>>;
  fullName: string;
  expertise: string[];
  experience: string | null;
  languages: string[];
  /** RM per session, as typed */
  fee: string;
  // optional profile details (shown to patients)
  title: string;
  gender: 'male' | 'female' | null;
  mohLicenseNo: string;
  bio: string;
  education: string;
  clinic: string;
  city: string;
  state: string;
  feeInPerson: string;
  email: string;
};

const EMPTY: Registration = {
  contact: '',
  documents: {},
  fullName: '',
  expertise: [],
  experience: null,
  languages: [],
  fee: '',
  title: '',
  gender: null,
  mohLicenseNo: '',
  bio: '',
  education: '',
  clinic: '',
  city: '',
  state: '',
  feeInPerson: '',
  email: '',
};

type Ctx = {
  registration: Registration;
  update: (patch: Partial<Registration>) => void;
  setDocument: (key: DocKey, doc: UploadedDoc | undefined) => void;
  /** the signed-in dietitian's saved details → the form */
  fillFromUser: (user: ApiUser) => void;
  reset: () => void;
};

const toDoc = (d: ApiDocument | null): UploadedDoc | undefined =>
  d ? { id: d.id, status: d.status, uri: d.download_url ?? '', name: d.name, size: d.size, type: d.type } : undefined;

const RegistrationContext = createContext<Ctx | null>(null);

// Dietitian sign-up / profile form, shared by the registration screens and Edit Profile.
export function RegistrationProvider({ children }: { children: React.ReactNode }) {
  const [registration, setRegistration] = useState<Registration>(EMPTY);

  const update = useCallback(
    (patch: Partial<Registration>) => setRegistration(prev => ({ ...prev, ...patch })),
    [],
  );

  const setDocument = useCallback(
    (key: DocKey, doc: UploadedDoc | undefined) =>
      setRegistration(prev => ({ ...prev, documents: { ...prev.documents, [key]: doc } })),
    [],
  );

  const fillFromUser = useCallback(
    (u: ApiUser) =>
      setRegistration(prev => ({
        ...prev,
        contact: u.email ?? u.phone ?? prev.contact,
        documents: { certificate: toDoc(u.documents.certificate), identity: toDoc(u.documents.identity) },
        fullName: u.profile.full_name || u.name || '',
        expertise: u.profile.expertise ?? [],
        experience: u.profile.experience ?? null,
        languages: u.profile.languages ?? [],
        fee: u.profile.fee != null ? String(u.profile.fee) : '',
        title: u.profile.title ?? '',
        gender: u.profile.gender,
        mohLicenseNo: u.profile.moh_license_no ?? '',
        bio: u.profile.bio ?? '',
        education: u.profile.education ?? '',
        clinic: u.profile.clinic ?? '',
        city: u.profile.city ?? '',
        state: u.profile.state ?? '',
        feeInPerson: u.profile.fees?.in_person != null ? String(u.profile.fees.in_person) : '',
        email: u.email ?? '',
      })),
    [],
  );

  const reset = useCallback(() => setRegistration(EMPTY), []);

  const value = useMemo<Ctx>(
    () => ({ registration, update, setDocument, fillFromUser, reset }),
    [registration, update, setDocument, fillFromUser, reset],
  );

  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
}

export function useRegistration() {
  const ctx = useContext(RegistrationContext);
  if (!ctx) {
    throw new Error('useRegistration must be used inside RegistrationProvider');
  }
  return ctx;
}
