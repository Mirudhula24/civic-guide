/**
 * Frontend scheme catalogue adapted from backend/data/schemes.json.
 * schemeId values are deterministic and must stay stable across builds.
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

export const SCHEMES: Scheme[] = [
  {
    schemeId: "SCHEME_CENTRAL_SECTOR_SCHOLARSHIP",
    schemeName: "Central Sector Scholarship Scheme",
    category: "education",
    description:
      "Government scholarship program that provides financial assistance to meritorious students from low-income families to pursue higher education.",
    eligibility:
      "Students scoring above 80% in Class 12 with family income below ₹8 lakh.",
    benefits:
      "₹10,000 per year for undergraduate studies and ₹20,000 per year for postgraduate studies.",
    keywords: ["scholarship", "students", "education", "छात्रवृत्ति"],
  },
  {
    schemeId: "SCHEME_AYUSHMAN_BHARAT",
    schemeName: "Ayushman Bharat",
    category: "health",
    description:
      "Health insurance scheme providing financial protection for medical treatment.",
    eligibility:
      "Families identified in the Socio-Economic Caste Census database.",
    benefits: "Health coverage up to ₹5 lakh per family per year.",
    keywords: [
      "ayushman",
      "health",
      "insurance",
      "hospital",
      "आयुष्मान",
      "स्वास्थ्य",
      "चिकित्सा",
      "மருத்துவம்",
    ],
  },
];
