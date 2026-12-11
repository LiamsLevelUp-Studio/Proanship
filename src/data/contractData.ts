export interface ContractRule {
  number: number;
  title: string;
  category: 'Schedule & Effort' | 'Work & Stipend' | 'Rights & Conduct';
  clause: string;
  firstOffense: string;
  repeatOffense: string;
  organizationApplies?: boolean;
  whyItMatters?: string;
  organizationPenaltyNote?: string;
}

export interface ContractMetadata {
  shipName: string;
  motto: string;
  voyageYears: number;
  projectLabel: string;
  authorName: string;
  classTitle: string;
  effectiveDate: string;
  citizenName: string;
  citizenRole: string;
  cabinId: string;
  keepSignatureBlankInWord: boolean;
}

export const DEFAULT_METADATA: ContractMetadata = {
  shipName: 'PROANSHIP',
  motto: 'FIX THE WORLD',
  voyageYears: 150,
  projectLabel: 'English Project — Interstellar Social Charter',
  authorName: '',
  classTitle: 'English Literature & Composition',
  effectiveDate: 'Launch Year 001',
  citizenName: '',
  citizenRole: 'Student & Citizen',
  cabinId: '',
  keepSignatureBlankInWord: false,
};

export const CRISIS_BACKGROUND = {
  kicker: 'The Backstory · Why Proanship Exists',
  heading: 'After Earth’s Collapse, Humanity Needed More Than Survival.',
  paragraphs: [
    'Before Proanship launched, Earth suffered a devastating global crisis—driven by greed, inequality, pollution, and fractured leadership—that wiped out almost the entire human population. The few survivors realized that simply escaping into space would mean nothing if they brought the same broken habits with them.',
    'Proanship ("Fix the World") was built as a 150-year interstellar ark: a self-contained city among the stars designed to nurture three generations of healthy, educated, and compassionate citizens. Every rule aboard the ship exists to protect human dignity, prevent burnout, and guarantee that nobody is left behind.',
  ],
};

export const VOYAGE_TIMELINE = [
  {
    era: 'Years 001 – 050',
    title: 'Foundation & Learning',
    summary:
      'Survivors stabilize life-support ecosystems, establish the 10:00 AM–5:00 PM daily rhythm, and guarantee free schooling and grade-based living stipends for every citizen.',
  },
  {
    era: 'Years 051 – 100',
    title: 'Generational Stewardship',
    summary:
      'Children born aboard Proanship inherit the ship’s engineering, arts, and science academies—free from discrimination, prejudice, bullying, and uniform policing.',
  },
  {
    era: 'Years 101 – 150',
    title: 'Arrival & World Renewal',
    summary:
      'Guided by a century and a half of fair justice and mutual care, the third generation prepares to settle a new home world—or return to a healed Earth—without repeating the past.',
  },
];

export const PREAMBLE_PARAGRAPHS: string[] = [
  'Following the Global Crisis that brought life on Earth to near extinction, PROANSHIP was built to carry humanity through space for 150 years to establish a wiser, fairer society. By signing this contract, every passenger pledges to follow the Ten Rules below and accept fair, restorative accountability when a rule is broken.',
];

export const DEFAULT_RULES: ContractRule[] = [
  {
    number: 1,
    title: '10:00 AM Arrival Deadline',
    category: 'Schedule & Effort',
    clause:
      'Everyone must arrive at school or work by the 10:00 AM deadline; no institution may mandate an earlier start.',
    firstOffense: 'Recorded late notice and private advisor check-in.',
    repeatOffense: 'Supervised afternoon make-up study (never past 17:00).',
    organizationApplies: true,
    whyItMatters:
      'Healthy sleep and unhurried mornings help students learn better and keep workers alert in a closed space environment. Setting the deadline at 10:00 AM ensures no school or employer can exhaust people with early-morning schedules, while still keeping everyone punctual and reliable.',
    organizationPenaltyNote:
      'If a school or work organization forces citizens to arrive earlier than 10:00 AM, it receives an Official Warning on the first violation and Operational Suspension on repeat violations.',
  },
  {
    number: 2,
    title: '5:00 PM (17:00) Dismissal',
    category: 'Schedule & Effort',
    clause:
      'Everyone goes home at 5:00 PM (17:00) when school and work sessions end for rest and personal time.',
    firstOffense: 'Advisory reminder and logged mandatory rest next day.',
    repeatOffense: '3-day pause on non-essential late commons access.',
    organizationApplies: true,
    whyItMatters:
      'On old Earth, overwork led to burnout and neglected families. By ending all school and work shifts promptly at 5:00 PM (17:00), Proanship protects everyone’s evening hours for dinner, rest, hobbies, and spending time with loved ones.',
    organizationPenaltyNote:
      'If a school or workplace keeps students or workers past 5:00 PM (17:00), it receives an Official Warning first and Operational Suspension if repeated.',
  },
  {
    number: 3,
    title: 'Maximum Honest Effort',
    category: 'Schedule & Effort',
    clause:
      'Everyone must try their hardest in school and work so our 150-year ship community thrives.',
    firstOffense: 'Mentor check-in and personalized 2-week study/work plan.',
    repeatOffense: 'Guided skill coaching and paused entertainment credits.',
    whyItMatters:
      'A spacecraft crossing deep space for 150 years cannot run on apathy. Trying your hardest does not mean being perfect—it means giving honest effort in your classes or job so you grow capable of helping the society succeed.',
  },
  {
    number: 4,
    title: 'Work Choice & Mandatory School',
    category: 'Work & Stipend',
    clause:
      'Everyone has a free choice to work or not, but attending school is mandatory for all citizens.',
    firstOffense: 'Wellness check and catch-up tutoring for missed class.',
    repeatOffense: 'Escorted attendance and weekend academic workshops.',
    whyItMatters:
      'Citizens should never be forced into jobs they hate out of fear of poverty. At the same time, everyone aboard Proanship must attend school so every person understands science, ethics, history, and how to care for our shared world.',
  },
  {
    number: 5,
    title: 'Grade-Based Living Stipend',
    category: 'Work & Stipend',
    clause:
      'Citizens without a job receive a living stipend until employed, with the amount scaled fairly by their school grades.',
    firstOffense: 'Stipend tier review and financial literacy counseling.',
    repeatOffense: 'Community service repayment and weekly stipend audits.',
    whyItMatters:
      'Because working is optional, citizens who focus on studying or have not yet taken a job still need money to live comfortably. Scaling that stipend by school grades rewards curiosity and effort in class while keeping basic food, shelter, and healthcare guaranteed for all.',
  },
  {
    number: 6,
    title: 'Zero Discrimination',
    category: 'Rights & Conduct',
    clause:
      'No discrimination against any citizen based on background, ethnicity, gender, age, ability, or beliefs.',
    firstOffense: 'Written warning, empathy seminar, and mediated apology.',
    repeatOffense: 'Removal from leadership roles and 20 hrs community service.',
    whyItMatters:
      'Humanity’s survival depends on unity. Every person aboard Proanship is granted equal standing in classrooms, workplaces, housing, and leadership—regardless of who they are or where they came from.',
  },
  {
    number: 7,
    title: 'Zero Prejudice',
    category: 'Rights & Conduct',
    clause:
      'Prejudiced remarks, stereotyping, or unfair judgment against any fellow citizen are strictly prohibited.',
    firstOffense: 'Restorative dialogue and written reflection assignment.',
    repeatOffense: 'Ethics coursework and 14-day public forum restriction.',
    whyItMatters:
      'Discrimination often begins with quiet stereotypes and prejudiced remarks. Stopping prejudice early through honest dialogue and education keeps our society welcoming and open-minded across all 150 years.',
  },
  {
    number: 8,
    title: 'No Stealing',
    category: 'Rights & Conduct',
    clause:
      'Taking or hiding another citizen’s belongings, credits, or shared ship property without permission is forbidden.',
    firstOffense: 'Full return/replacement plus 10 hrs ship repair service.',
    repeatOffense: 'Restitution, 30 hrs maintenance, and 30-day curfew.',
    whyItMatters:
      'On a ship with finite supplies, trust is everything. Respecting personal belongings and shared ship tools prevents conflict, and fair restitution ensures stolen items are always returned or replaced.',
  },
  {
    number: 9,
    title: 'Freedom of School Attire',
    category: 'Rights & Conduct',
    clause:
      'Students may show up to school wearing whatever they want (provided basic lab safety is respected).',
    firstOffense: 'Anyone mocking student attire is mediated under Rule 10.',
    repeatOffense: 'Repeated attire harassment escalates to bullying sanctions.',
    organizationApplies: true,
    whyItMatters:
      'Restrictive dress codes waste learning time and punish individuality. Letting students wear whatever they feel comfortable in builds confidence, creativity, and self-expression inside the academy.',
    organizationPenaltyNote:
      'If any school organization punishes a student for what they wear or enforces an unauthorized dress code, it receives an Official Warning first and Operational Suspension if repeated.',
  },
  {
    number: 10,
    title: 'Zero Bullying',
    category: 'Rights & Conduct',
    clause:
      'Physical, verbal, social, or digital bullying is strictly prohibited anywhere aboard Proanship.',
    firstOffense: 'Safety separation, conflict counseling, and 7-day club pause.',
    repeatOffense: 'Behavioral probation, 25 hrs service, and supervised transit.',
    whyItMatters:
      'Nobody can learn or thrive while afraid of harassment. Immediate protection for targets combined with restorative counseling stops bullying without resorting to cruel or permanent exile.',
  },
];

export const ORGANIZATION_ACCOUNTABILITY = {
  title: 'Organization Accountability (Rules 1, 2, and 9)',
  summary:
    'If any school or work organization breaks Rule 1 (10:00 AM arrival), Rule 2 (5:00 PM / 17:00 dismissal), or Rule 9 (freedom of school attire), fair institutional penalties apply:',
  firstTierTitle: 'First Offense — Official Warning',
  firstTierBody:
    'Formal public warning requiring full correction of schedules or dress policies within 24 hours.',
  secondTierTitle: 'Repeat / Serious Offense — Suspension',
  secondTierBody:
    'Immediate Operational Suspension of offending leadership while citizens keep full academic credit and pay/stipend.',
};

export const FAIR_JUSTICE_PRINCIPLES: string[] = [
  'Right to Be Heard: Every citizen or organization may explain their side to a neutral Ship Mediator before penalties apply.',
  'Fair & Proportional Consequences: First violations emphasize warnings and growth; repeat violations require restorative community service.',
  'Protected Basic Needs: No punishment may ever revoke food, safe shelter, medical care, or the right to attend school.',
];

export const PLEDGE_TEXT =
  'I have read and agree to all Ten Rules of Proanship, the Organization Accountability Clause, and the Fair Justice consequences above for our 150-year mission to build a better society.';
