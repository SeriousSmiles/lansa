import table from '@/assets/resources/table-and-tray-etiquette.jpg';
import phrasebook from '@/assets/resources/island-phrasebook.jpg';
import recovery from '@/assets/resources/guest-complaint-recovery.jpg';
import bar from '@/assets/resources/bar-and-glassware.jpg';
import barista from '@/assets/resources/barista-standards.jpg';
import rooms from '@/assets/resources/room-turnover.jpg';
import food from '@/assets/resources/food-safety-essentials.jpg';
import career from '@/assets/resources/land-a-hospitality-role.jpg';
import shifts from '@/assets/resources/tips-and-shifts.jpg';

/** Cover photo per resource slug (kept out of the content file so the PDF script can read it). */
export const RESOURCE_COVERS: Record<string, string> = {
  'table-and-tray-etiquette': table,
  'island-phrasebook': phrasebook,
  'guest-complaint-recovery': recovery,
  'bar-and-glassware': bar,
  'barista-standards': barista,
  'room-turnover': rooms,
  'food-safety-essentials': food,
  'land-a-hospitality-role': career,
  'tips-and-shifts': shifts,
};

export const resourcePdfHref = (slug: string) => `/downloads/resources/lansa-${slug}.pdf`;
