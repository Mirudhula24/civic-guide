/**
 * Frontend scheme catalogue.
 * schemeId values must stay stable across builds.
 * Add new entries only when scheme details are verified from a reliable source.
 */

export type Scheme = {
  schemeId: string;
  schemeName: string;
  category: string;
  description: string;
  eligibility: string;
  benefits: string;
  keywords: string[];
};

/** Browse/Apply catalogue — intentionally empty until S3-backed schemes are wired. */
export const SCHEMES: Scheme[] = [];
