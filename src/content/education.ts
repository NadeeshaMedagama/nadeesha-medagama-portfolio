import type { Certification, Education } from "@/types/content";

/** Source: CV (March 2026). */
export const education: Education[] = [
  {
    institution: "University of Kelaniya",
    qualification: "BSc (Hons) in Software Engineering",
    period: "2023 – Present",
    detail: "Current GPA 3.46 / 4.00",
  },
  {
    institution: "Sri Sumangala College, Panadura",
    qualification: "G.C.E. Advanced Level, Physical Science stream",
    period: "2021",
  },
];

/**
 * Source: CV for the names and issuers. Years and certificate links come from
 * the previous portfolio. The CoDeKu link was labelled "Kubernetes
 * Administrator" there; confirm it is the "Kubernetes from 100 Feet"
 * certificate listed on the CV.
 */
export const certifications: Certification[] = [
  {
    name: "Kubernetes from 100 Feet",
    issuer: "CoDeKu Academy",
    year: 2025,
    href: "https://drive.google.com/file/d/1XhgIks8hhSxauR6T1W9JkbpYLmjIz-oZ/view",
  },
  {
    name: "IEEEXtreme 18.0 Programming Competition",
    issuer: "IEEE",
    year: 2024,
    href: "https://drive.google.com/file/d/14DhMJPqfrUtTq4KH0Ld2mLE0_zljHxBR/view",
  },
  {
    name: "Beginner's Guide to JavaScript",
    issuer: "Alison",
    year: 2024,
    href: "https://alison.com/user/pdf/4139/certificate",
  },
  {
    name: "Dark and Deep Web",
    issuer: "ET School",
    year: 2023,
    href: "https://drive.google.com/file/d/1lmX-iRFQMcjYIL2dfD-PB9EOVHDkBy93/view",
  },
  { name: "Python Programming", issuer: "SCSSA" },
  { name: "Fundamentals of HTML", issuer: "Alison" },
];

/** Source: CV, volunteering section. */
export const community: { role: string; organisation: string }[] = [
  { role: "Committee Member", organisation: "IEEE Computer Society, University of Kelaniya" },
  { role: "PR Coordinator", organisation: "LEO Club, University of Kelaniya" },
  { role: "Member", organisation: "Software Engineering Students' Association" },
];
