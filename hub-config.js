// ============================================================
// PELUSO GROUP HUB — settings
// This is the only file you need to edit day to day.
// Change something, then "Commit changes" on GitHub. It goes live in about a minute.
// ============================================================

window.HUB_CONFIG = {

  // Links to every tool. Paste the real address between the quotes.
  // Leave "" if a tool isn't ready yet — its button shows "Coming soon".
  links: {
    workAllocation:     "https://script.google.com/a/macros/pelusogroup.com.au/s/AKfycbyHCnrm42ANcqjMEUT4daEgzC9FjQHOJOmWGMi8tmSQQlZ0cagoeWm4NM0qhfdApfuZ/exec",
    insuranceDashboard: "dashboard.html",   // Peluso Group Dashboard (in the hub)
    jobMap:             "https://script.google.com/a/macros/pelusogroup.com.au/s/AKfycby54nTs37l_oWAS_CyRI1ci25JB2tLAu_lhAXPuyv8dnlDO2w245SKMGdmNMFvG4_VO/exec",
    dailyHuddle:        "",
    adminKpiTracker:    "",
    skillsMatrix:       "",
    employmentHero:     "https://secure.employmenthero.com",
    workGuru:           "https://app.workguru.io/App/Dashboard",
    in4mo:              "https://in4mo.audatex.com.au",
    buildPass:          "https://app.buildpass.com.au/",
    buildxact:          "https://app.buildxact.com/",
    breadcrumb:         "https://dashboard.1breadcrumb.com/",
    smartsheet:         "https://app.smartsheet.com/b/home",
    ezzyBills:          "https://ui2.ezzydoc.com/login",
    xeroMe:             "https://me.xero.com/",
    googleDrive:          "https://drive.google.com/drive/folders/1LlOrC9YUZOSRuHhxf1__GYBziqlKN7Vo?usp=drive_link",
    gemini:               "https://gemini.google.com/app",
    googleCalendar:       "https://calendar.google.com/calendar/u/0/r/week",
    googleChat:           "https://chat.google.com/app/home",
    gmail:                "https://mail.google.com/mail/u/0/#inbox",
    insuranceMinor:       "https://drive.google.com/drive/folders/1GviFugZWmKOeE9Yp098cbGsUh5cVcLRv",
    companyPolicies:      "https://drive.google.com/drive/folders/1ThQEj3kA9TLRYUyv3MxvC8z8SRDeY-36?usp=sharing",
    newTradeRequest:      "https://docs.google.com/forms/d/e/1FAIpQLSfLcjtjeAXENeiEzjKgwM5YJuo3FzFB6ociakuVlRwsM8K8fA/viewform?usp=header",
    creditCardApplication:"https://docs.google.com/forms/d/e/1FAIpQLSeIdogjLFK1lLh13QLLDN491djP4xpbkQ5tm4Xxi1BEnNCU6A/viewform",
    privateTenders:       "https://drive.google.com/drive/folders/1CCv8LPqBH6iGLgRTPfzC-0TsAHzpYObA",
    privateJobs:          "https://drive.google.com/drive/folders/1mC6tD5IoMlKMIGqHnIcvXkjjaF4RMOtF?usp=drive_link",
    safetyCulture:        "https://mitti.com/login",
    companyPhoneList:   "https://docs.google.com/spreadsheets/d/1R-C_bPWIWX33M3O2fgYTTswiucYiwYnra-04KAZtab4/edit",
    tradeContacts:      "https://docs.google.com/document/d/1xGIie4hmBDSS9hkWduriwNO3eZ7V579B0veNYbkWw30/edit",
    teamGuides:         "",
    officerGuide:       "",
    templates:          "",
    orgChart:           "org-chart.html"
  },

  // Who sees the Management tab. Lower case work emails.
  // (The real lock is the Cloudflare Access rule on /management —
  //  this list only hides the tab from everyone else.)
  management: [
    "alli@pelusogroup.com.au",        // Operations Assistant
    "dante@pelusogroup.com.au",       // Operations Manager
    "steven@pelusogroup.com.au",      // Managing Director
    "smicallef@mastermenders.com",    // Building & Insurance Manager
    "samantha@pelusogroup.com.au",    // Project Coordinator / Executive Assistant
    "alex@pelusogroup.com.au",        // Finance Manager
    "vince@mastermenders.com"         // Construction Manager
  ],

  // Company updates on the home page. Newest first.
  // team: "All staff", "Construction" or "Insurance"
  // Optional: link (a web address) and linkText (the button words).
  updates: [
    { date: "Mon 7 Dec", team: "All staff", title: "New: the WorkGuru Guide",
      text: "Job numbers, what each status means and what to do next, for the Insurance and Construction teams. Pick your department at the top. Also new: How a Job Moves in the Org chart.",
      link: "guide.html", linkText: "Open the guide" },
    { date: "Wed 16 Dec", team: "All staff", title: "Apply for your Christmas shutdown leave",
      text: "Full-time: apply in Employment Hero by Wed 16 Dec. Taking the full break? Enter Fri 25 Dec to Fri 8 Jan as one request. Casuals: mark the days you're unavailable. Not enough leave? Talk to Alex first.",
      link: "https://secure.employmenthero.com", linkText: "Apply in Employment Hero" },
    { date: "Sat 12 Dec", team: "All staff", title: "Christmas party",
      text: "6:30 pm to midnight at Studio Amaro (Basement Room), 168 Chapel St, Windsor. Changed your plans or dietary needs? Let Lakisha know." },
    { date: "Thu 17 Dec", team: "Construction", title: "Monthly Construction Workshop", text: "[Time, place, agenda link]" },
    { date: "24 Dec – 11 Jan", team: "All staff", title: "Christmas shutdown",
      text: "Office closes at 1:00 pm Thursday 24 December and reopens Monday 11 January. Pay day stays the same: paid Tuesday 29 December." }
  ]
};
