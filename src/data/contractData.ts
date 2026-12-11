export interface ContractRule {
  number: number;
  title: string;
  category: 'Schedule & Effort' | 'Work & Stipend' | 'Rights & Conduct';
  clause: string;
  firstOffense: string;
  repeatOffense: string;
  organizationApplies?: boolean;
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
  },
  {
    number: 3,
    title: 'Maximum Honest Effort',
    category: 'Schedule & Effort',
    clause:
      'Everyone must try their hardest in school and work so our 150-year ship community thrives.',
    firstOffense: 'Mentor check-in and personalized 2-week study/work plan.',
    repeatOffense: 'Guided skill coaching and paused entertainment credits.',
  },
  {
    number: 4,
    title: 'Work Choice & Mandatory School',
    category: 'Work & Stipend',
    clause:
      'Everyone has a free choice to work or not, but attending school is mandatory for all citizens.',
    firstOffense: 'Wellness check and catch-up tutoring for missed class.',
    repeatOffense: 'Escorted attendance and weekend academic workshops.',
  },
  {
    number: 5,
    title: 'Grade-Based Living Stipend',
    category: 'Work & Stipend',
    clause:
      'Citizens without a job receive a living stipend until employed, with the amount scaled fairly by their school grades.',
    firstOffense: 'Stipend tier review and financial literacy counseling.',
    repeatOffense: 'Community service repayment and weekly stipend audits.',
  },
  {
    number: 6,
    title: 'Zero Discrimination',
    category: 'Rights & Conduct',
    clause:
      'No discrimination against any citizen based on background, ethnicity, gender, age, ability, or beliefs.',
    firstOffense: 'Written warning, empathy seminar, and mediated apology.',
    repeatOffense: 'Removal from leadership roles and 20 hrs community service.',
  },
  {
    number: 7,
    title: 'Zero Prejudice',
    category: 'Rights & Conduct',
    clause:
      'Prejudiced remarks, stereotyping, or unfair judgment against any fellow citizen are strictly prohibited.',
    firstOffense: 'Restorative dialogue and written reflection assignment.',
    repeatOffense: 'Ethics coursework and 14-day public forum restriction.',
  },
  {
    number: 8,
    title: 'No Stealing',
    category: 'Rights & Conduct',
    clause:
      'Taking or hiding another citizen’s belongings, credits, or shared ship property without permission is forbidden.',
    firstOffense: 'Full return/replacement plus 10 hrs ship repair service.',
    repeatOffense: 'Restitution, 30 hrs maintenance, and 30-day curfew.',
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
  },
  {
    number: 10,
    title: 'Zero Bullying',
    category: 'Rights & Conduct',
    clause:
      'Physical, verbal, social, or digital bullying is strictly prohibited anywhere aboard Proanship.',
    firstOffense: 'Safety separation, conflict counseling, and 7-day club pause.',
    repeatOffense: 'Behavioral probation, 25 hrs service, and supervised transit.',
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
