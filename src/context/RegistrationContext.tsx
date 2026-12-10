import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type UploadedDoc = {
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
};

const EMPTY: Registration = {
  contact: '',
  documents: {},
  fullName: '',
  expertise: [],
  experience: null,
  languages: [],
  fee: '',
};

type Ctx = {
  registration: Registration;
  update: (patch: Partial<Registration>) => void;
  setDocument: (key: DocKey, doc: UploadedDoc | undefined) => void;
};

const RegistrationContext = createContext<Ctx | null>(null);

// Dietitian sign-up data, collected across the registration screens.
// TODO: submit to the API (upload documents, create the consultant profile).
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

  const value = useMemo<Ctx>(() => ({ registration, update, setDocument }), [registration, update, setDocument]);

  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
}

export function useRegistration() {
  const ctx = useContext(RegistrationContext);
  if (!ctx) {
    throw new Error('useRegistration must be used inside RegistrationProvider');
  }
  return ctx;
}
