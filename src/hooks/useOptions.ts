import { useEffect, useState } from 'react';
import { ApiOptions, getOptions } from '../api/dietitian';

// Defaults until GET /options answers (and if it can't be reached).
const FALLBACK: Pick<ApiOptions, 'expertise' | 'experience' | 'languages' | 'follow_up_options' | 'decline_reasons'> = {
  expertise: [
    'Weight Loss',
    'Diabetes',
    'Renal Care',
    'Sports Nutrition',
    'Paediatrics',
    'PCOS',
    'Cardiac Nutrition',
    'Clinical Nutrition',
  ],
  experience: ['Less than 1 year', '1-2 years', '2-5 years', '5-10 years', '10+ years'],
  languages: ['Malay', 'English', 'Chinese', 'Tamil'],
  follow_up_options: ['1 Week', '2 Weeks', '4 Weeks', '6 Weeks', '8 Weeks', '3 Months', 'No follow-up needed'],
  decline_reasons: [
    'Not available at this time',
    'Outside my area of expertise',
    'Schedule conflict',
    'Personal emergency',
    'Other',
  ],
};

let cached: ApiOptions | null = null;
let inflight: Promise<ApiOptions> | null = null;

/** GET /options (public), fetched once per app run. */
export function useOptions() {
  const [options, setOptions] = useState<ApiOptions | null>(cached);
  useEffect(() => {
    if (cached) {
      return;
    }
    inflight = inflight ?? getOptions();
    inflight
      .then(o => {
        cached = o;
        setOptions(o);
      })
      .catch(() => {
        inflight = null;
      });
  }, []);
  return {
    expertise: options?.expertise?.length ? options.expertise : FALLBACK.expertise,
    experience: options?.experience?.length ? options.experience : FALLBACK.experience,
    languages: options?.languages?.length ? options.languages : FALLBACK.languages,
    followUpOptions: options?.follow_up_options?.length ? options.follow_up_options : FALLBACK.follow_up_options,
    declineReasons: options?.decline_reasons?.length ? options.decline_reasons : FALLBACK.decline_reasons,
  };
}
