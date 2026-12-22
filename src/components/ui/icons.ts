import {
  BriefcaseBusiness,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  Mail,
  MapPin,
  PenLine,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { GlanceIcon } from "@/types/content";

/**
 * One icon per home-page section. The sidebar, the mobile menu and each
 * section heading use the same icon, so a section is recognisable everywhere.
 */
export const sectionIcons: Record<string, LucideIcon> = {
  about: UserRound,
  experience: BriefcaseBusiness,
  projects: FolderKanban,
  research: FlaskConical,
  skills: Wrench,
  education: GraduationCap,
  writing: PenLine,
  contact: Mail,
};

export const glanceIcons: Record<GlanceIcon, LucideIcon> = {
  education: GraduationCap,
  experience: BriefcaseBusiness,
  research: FlaskConical,
  location: MapPin,
};
