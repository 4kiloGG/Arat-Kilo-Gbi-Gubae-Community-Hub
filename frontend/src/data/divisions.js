// Public sample data for FE-03. Names and stated responsibilities come from
// docs/Requirements document.md. Replace this loader with GET /divisions
// when the backend endpoint is available.
export const divisions = [
  { id: '1', slug: 'members-care', name: "አባላት እንክብካቤ ክፍል (Members’ Care)", summary: 'Organizes members into families and Hawaryats and follows up on participation.', details: 'The division also coordinates family allocation, attendance and confession-father information.', sortOrder: 1 },
  { id: '2', slug: 'apologetics', name: 'እቅበተ እምነት ክፍል (Apologetics)', summary: 'Supports teaching and defense of the faith through courses, Bible study and discussions.', details: 'Its website activities include Bible study schedules, learning resources and course announcements.', sortOrder: 2 },
  { id: '3', slug: 'batch', name: 'ባች ክፍል (Batch)', summary: 'Plans programs, prepares venues and mobilizes participants.', details: 'The division publishes event announcements and prepares media for its programs.', sortOrder: 3 },
  { id: '4', slug: 'vocation-charity', name: 'ሙያ እና በጎ አድራጎት ክፍል (Vocation & Charity)', summary: 'Supports people in need and helps the church through materials or labor.', details: 'The division shares volunteer service opportunities and requests for help.', sortOrder: 4 },
  { id: '5', slug: 'development', name: 'ልማት ክፍል (Development)', summary: 'Runs income-generating activities and fundraising projects.', details: 'Activities include dorm sales, sticker orders and the 4K Shop.', sortOrder: 5 },
  { id: '6', slug: 'information', name: 'መረጃ ክፍል (Information)', sortOrder: 6 },
  { id: '7', slug: 'communication', name: 'ግንኙነት ክፍል (Communication/Relations)', summary: 'Coordinates relationships with Sunday schools, sister gibi gubaes and graduates.', details: 'The division also handles service requests from outside groups.', sortOrder: 7 },
  { id: '8', slug: 'language-special-needs', name: 'ቋንቋ እና ልዩ ፍላጎት (Language & Special Needs)', sortOrder: 8 },
  { id: '9', slug: 'finance-property', name: 'ሒሳብ እና ንብረት ክፍል (Finance & Property)', sortOrder: 9 },
  { id: '10', slug: 'mezmur', name: 'መዝሙር (Mezmur)', sortOrder: 10 },
  { id: '11', slug: 'education', name: 'ትምህርት ክፍል (Education)', summary: 'Runs the Abnet course.', sortOrder: 11 },
  { id: '12', slug: 'audit', name: 'ኦዲት ክፍል (Audit)', sortOrder: 12 },
  { id: '1-1', parentId: '1', slug: 'hawaryats', name: 'Hawaryats', summary: 'Oversee families.', sortOrder: 1 },
  { id: '2-1', parentId: '2', slug: 'bete-hasasiyan', name: 'ቤተ ኃሳስያን', sortOrder: 1 },
  { id: '2-2', parentId: '2', slug: 'bete-metsihaf-kidus', name: 'ቤተ መጽሐፍ ቅዱስ', sortOrder: 2 },
  { id: '3-1', parentId: '3', slug: 'media', name: 'ሚዲያ ክፍል (Media)', summary: 'Prepares posters, videos and other announcements for social media.', sortOrder: 1 },
  { id: '3-2', parentId: '3', slug: 'mobilization', name: 'ቅስቀሳ ክፍል (Mobilization)', summary: 'Encourages students to participate in programs and activities.', sortOrder: 2 },
  { id: '3-3', parentId: '3', slug: 'venue-preparation', name: 'ቦታ ዝግጅት ክፍል (Venue Preparation)', summary: 'Prepares venues before programs.', sortOrder: 3 },
  { id: '3-4', parentId: '3', slug: 'tsiwa', name: 'ጽዋ ክፍል (Tsiwa)', summary: 'Prepares and coordinates the monthly Tsiwa of Our Lady.', sortOrder: 4 },
  { id: '3-5', parentId: '3', slug: 'batch-representatives', name: 'Batch representatives (years 1–4)', sortOrder: 5 },
];

export async function loadSampleDivisions() {
  return divisions;
}
