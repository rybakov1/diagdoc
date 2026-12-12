import { audiGuides } from "./foreign-audi";
import { hondaGuides } from "./foreign-honda";
import { koreanGuides } from "./foreign-korean";
import { mazdaNissanGuides } from "./foreign-mazda-nissan";
import { toyotaGuides } from "./foreign-toyota";
import { volkswagenGuides } from "./foreign-volkswagen";
import type { BrandCodeGuide } from "./shared";

export const foreignGuides: BrandCodeGuide[] = [
  ...audiGuides,
  ...hondaGuides,
  ...koreanGuides,
  ...mazdaNissanGuides,
  ...toyotaGuides,
  ...volkswagenGuides,
];
