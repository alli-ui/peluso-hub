// Peluso Group team: who's in each department. Used by the Org chart, How a Job Moves and the team pages.
// Each person: [initials, name as shown, job title, avatar colour]. Edit here and every page updates.
var TOP = { i: 'SP', n: 'Steven Peluso', t: 'Peluso Group', c: '#000', eb: 'Managing Director' };
var TOP_ASSIST = { i: 'SH', n: 'Samantha H', t: 'Executive Assistant', c: '#C2185B' };
var OPS = { i: 'DP', n: 'Dante Peluso', t: 'Operations Manager', c: '#8E1B1F', eb: 'Operations' };
var OPS_ASSIST = { i: 'AB', n: 'Allison B', t: 'Operations Assistant', c: '#2E3A8C' };
var DEPTS = [
  { id: 'insurance', name: 'Insurance', dc: '#000', tags: [['Master Menders', 'mm']],
    about: 'Runs each claim from allocation to approved scope. Approved repairs go to Construction.',
    lead: { i: 'SM', n: 'Steve M', t: 'Building & Insurance Manager', c: '#8E1B1F' },
    groups: [
      ['Insurance team leader', [['JR', 'Joanne R', 'Insurance Team Leader', '#2E3A8C']]],
      ['Insurance assistant', [['LP', 'Lakisha P', 'Insurance Assistant', '#2E3A8C']]],
      ['Claims officers', [['AD', 'Ace D', 'Claims Officer', '#7B3FD1', 'makesafe'], ['KA', 'Kazi A', 'Claims Officer', '#7B3FD1', 'makesafe'], ['MN', 'Maria N', 'Claims Officer', '#7B3FD1', 'makesafe'], ['BP', 'Belinda P', 'Claims Officer', '#7B3FD1', 'makesafe']]],
      ['Building assessors', [['WH', 'Wendy H', 'Building Assessor', '#C2410C']]],
      ['Data analyst', [['RH', 'Ritah H', 'Offshore Data Analyst', '#3F3F46']]]
    ] },
  { id: 'precon', name: 'Preconstruction', dc: '#15803D', tags: [['Peluso Build', ''], ['Master Menders', 'mm']],
    about: 'Prices the job, signs the contract and gets it ready to build. Insurance or private.',
    lead: { i: '', n: 'Position open', t: 'Preconstruction Manager', c: 'transparent', vacant: true },
    groups: [
      ['Project coordinator', [['SH', 'Samantha H', 'Project Coordinator', '#C2185B', 'enquiries']]],
      ['Senior estimator', [['MH', 'Michael H', 'Senior Estimator', '#15803D']]],
      ['Estimating', [['LD', 'Lorenze D', 'Estimating', '#15803D']]],
      ['Project assistants', [['KB', 'Kaizleigh B', 'Selections', '#3F3F46'], ['MR', 'Marie R', 'Architecture / Permits / Variations', '#3F3F46', 'variations']]]
    ] },
  { id: 'construction', name: 'Construction', dc: '#8E1B1F', tags: [['Peluso Build', ''], ['Master Menders', 'mm']],
    about: 'Builds private jobs and insurance repairs.',
    lead: { i: 'VM', n: 'Vince M', t: 'Construction Manager', c: '#8E1B1F' },
    groups: [
      ['Project manager', [['HI', 'Harry I', 'Project Manager', '#2E3A8C']]],
      ['Supervisors', [['BT', 'Ben T', 'Supervisor', '#7B3FD1'], ['MK', 'Mitch K', 'Supervisor', '#7B3FD1'], ['IP', 'Ivan P', 'Supervisor', '#7B3FD1'], ['MD', 'Marlene D', 'Supervisor', '#7B3FD1']]],
      ['Senior foremen', [['PP', 'Peter P', 'Senior Foreman / Carpenter / Technical', '#0F766E'], ['SJ', 'Sandon J', 'Senior Foreman / Carpenter / Technical', '#0F766E']]],
      ['On the tools', [['LL', 'Lee L', 'Head Waterproofer', '#0E7490', 'waterproofing'], ['JH', 'John H', 'Waterproofer / Skilled Technician', '#0E7490', 'waterproofing'], ['RY', 'Rod Y', 'Carpenter', '#0E7490'], ['MN', 'Mateo N', 'Skilled Technician / Multi-trade', '#0E7490']]],
      ['Apprentice', [['NH', 'Nat H', 'Extra hands on site', '#fff']]]
    ] },
  { id: 'finance', name: 'Finance', dc: '#1D4ED8', tags: [['Entire Peluso Group', '']],
    about: 'Invoicing, supplier bills, payments and closing jobs.',
    lead: { i: 'AR', n: 'Alex R', t: 'Finance Manager', c: '#1D4ED8' },
    groups: [
      ['Accounts', [['CS', 'Coco S', 'Accounts', '#1D4ED8', 'accounts'], ['SS', 'Summer S', 'Accounts', '#1D4ED8', 'accounts'], ['RD', 'Rovelyn D', 'Accounts', '#1D4ED8', 'accounts']]]
    ] }
];

// Work emails we know. Anyone not listed shows "Coming soon".
var EMAILS = {
  'Dante Peluso': 'dante@pelusogroup.com.au', 'Allison B': 'alli@pelusogroup.com.au', 'Samantha H': 'samantha@pelusogroup.com.au',
  'Steve M': 'smicallef@mastermenders.com', 'Joanne R': 'joanne@mastermenders.com', 'Lakisha P': 'lakisha@mastermenders.com',
  'Marie R': 'marie@pelusogroup.com.au', 'Vince M': 'vince@mastermenders.com', 'Harry I': 'harry@mastermenders.com',
  'Ben T': 'ben@mastermenders.com', 'Mitch K': 'mitch@mastermenders.com', 'Ivan P': 'ivan@mastermenders.com', 'Marlene D': 'marlene@mastermenders.com',
  'Peter P': 'petepalmer@mastermenders.com', 'Sandon J': 'sandon@mastermenders.com',
  'Alex R': 'alex@pelusogroup.com.au', 'Coco S': 'coco@mastermenders.com', 'Summer S': 'summer@mastermenders.com',
  'Steven Peluso': 'steven@pelusogroup.com.au', 'Ace D': 'ace@mastermenders.com', 'Belinda P': 'belinda@mastermenders.com',
  'Kaizleigh B': 'kaizleigh@mastermenders.com', 'Kazi A': 'kazi@mastermenders.com', 'Maria N': 'maria@mastermenders.com',
  'Ritah H': 'ritah@mastermenders.com', 'Michael H': 'michael@pelusogroup.com.au', 'Lorenze D': 'lorenze@mastermenders.com',
  'Lee L': 'lee@mastermenders.com', 'Rovelyn D': 'rovelyn@mastermenders.com'
};
