export const UNO_MINDA_BRAND = {
  companyName: "Uno Minda",
  tagline: "DRIVING THE NEW",
  entity: "Uno Minda Kyoraku Ltd / SCS",
  corporateOffice: "Manesar, Gurgaon – 122004, India",
  logoPath: "/UNO_MINDA_Logo.png",
  colors: {
    blue: "#0095D9",
    blueDark: "#0077B3",
    blueLight: "#E6F5FC",
    red: "#E31E24",
    charcoal: "#2B2A29",
  },
  plants: [
    { code: "ALL", label: "All Plants" },
    { code: "BWL", label: "Bawal (BWL)" },
    { code: "GUJ", label: "Gujarat (GUJ)" },
    { code: "SUK", label: "Sukhrali / Manesar (SUK)" },
  ] as const,
} as const;

export const RAG_STYLES = {
  GREEN: {
    label: "Complete",
    dot: "bg-[#16A34A]",
    badge: "bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]",
  },
  YELLOW: {
    label: "In Progress",
    dot: "bg-[#EAB308]",
    badge: "bg-[#FEF9C3] text-[#A16207] border-[#FDE047]",
  },
  RED: {
    label: "Open Issue",
    dot: "bg-[#E31E24]",
    badge: "bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]",
  },
} as const;

export const GRADE_STYLES: Record<string, string> = {
  A: "bg-[#00B050] text-white",
  B: "bg-[#7030A0] text-white",
  C: "bg-[#E31E24] text-white",
  D: "bg-[#991B1B] text-white",
};