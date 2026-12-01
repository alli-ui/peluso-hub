// ============================================================
// PELUSO GROUP HUB — settings
// This is the only file you need to edit day to day.
// Change a link, save, and upload the folder again.
// ============================================================

window.HUB_CONFIG = {

  // Links to every tool. Paste the real address between the quotes.
  // Leave "" if a tool isn't ready yet — its button shows "Coming soon".
  links: {
    workAllocation:     "https://script.google.com/a/macros/pelusogroup.com.au/s/AKfycbyHCnrm42ANcqjMEUT4daEgzC9FjQHOJOmWGMi8tmSQQlZ0cagoeWm4NM0qhfdApfuZ/exec",
    insuranceDashboard: "",
    jobMap:             "https://script.google.com/a/macros/pelusogroup.com.au/s/AKfycby54nTs37l_oWAS_CyRI1ci25JB2tLAu_lhAXPuyv8dnlDO2w245SKMGdmNMFvG4_VO/exec",
    dailyHuddle:        "",
    adminKpiTracker:    "",
    skillsMatrix:       "",
    employmentHero:     "https://secure.employmenthero.com",
    workGuru:           "https://app.workguru.io/App/Dashboard",
    in4mo:              "",
    buildPass:          "",
    teamGuides:         "",
    officerGuide:       "",
    templates:          "",
    orgChart:           ""   // interactive org chart coming
  },

  // Who sees the Management tab. Lower case work emails.
  // (The real lock is the Cloudflare Access rule on /management —
  //  this list only hides the tab from everyone else.)
  management: [
    "alli@pelusogroup.com.au",
    "dante@pelusogroup.com.au"
    // add: Alex, Steven Peluso, Steven Micallef, Sam
  ],

  // Company updates on the home page. Newest first.
  // team: "All staff", "Construction" or "Insurance"
  updates: [
    { date: "Sat 12 Dec", team: "All staff",    title: "Christmas party",               text: "[Time and venue]" },
    { date: "Thu 17 Dec", team: "Construction", title: "Monthly Construction Workshop", text: "[Time, place, agenda link]" },
    { date: "24 Dec – 11 Jan", team: "All staff", title: "Christmas break",            text: "Office closed from Thursday 24 December. Back Monday 11 January." }
  ]
};
