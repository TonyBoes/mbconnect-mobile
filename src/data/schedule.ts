import type { ScheduleItem } from '../domain/schedule';

// 2026 MBC Annual Meeting — St. Charles Convention Center. Source: revised provisional
// program dated October 21, 2026 ("2026-proposed-revised-provisional-program(10.21.26).pdf").
// Covers the 4 Annual Meeting sessions (event: 'am') plus the Pastors' Conference
// (event: 'pc', Mon Oct 26 — provided by Tony 2026-08-06; morning = session 1, afternoon = 2).
// See dev-notes/2026-update-checklist.md.
export const PROGRAM_DATE = "October 21, 2026";

export const scheduleData: readonly ScheduleItem[] = [
    // Monday Afternoon, October 26, 2026 — Annual Meeting Session 1
    { title: "Music", time: "3:30 PM", detail: "Crossway Baptist with Charles Billingsley", icon: "musical-notes", event: "am", session: 1 },
    { title: "Call to Order", time: "3:35 PM", detail: "Dr. Wesley Vance", icon: "megaphone", event: "am", session: 1 },
    { title: "Welcome and Invocation", time: "", detail: "Michael Byrd", icon: "person", event: "am", session: 1 },
    { title: "Report on Enrollment", time: "", detail: "Dr. Richard Young", icon: "clipboard", event: "am", session: 1 },
    { title: "Report of Committee on Order of Business", time: "3:45 PM", detail: "Dennis Gard", icon: "bar-chart", event: "am", session: 1 },
    { title: "Announce Tellers Committee (DR Volunteers)", time: "", detail: "Dr. Wesley Vance", icon: "megaphone", event: "am", session: 1 },
    { title: "Credentials Committee Report – New Churches", time: "", detail: "Robert Shelton", icon: "clipboard", event: "am", session: 1 },
    { title: "Introduction of Miscellaneous Business", time: "3:55 PM", detail: "Dr. Wesley Vance", icon: "clipboard", event: "am", session: 1 },
    { title: "Worship", time: "4:10 PM", detail: "Crossway Baptist with Charles Billingsley", icon: "musical-notes", event: "am", session: 1 },
    { title: "Executive Director Address", time: "4:15 PM", detail: "Dr. Wes Fowler", icon: "mic", event: "am", session: 1, highlight: true },
    { title: "Benediction", time: "5:00 PM", detail: "Brian Jump", icon: "person", event: "am", session: 1 },

    // Monday Evening, October 26, 2026 — Annual Meeting Session 2
    { title: "Music", time: "6:30 PM", detail: "Crossway Baptist with Charles Billingsley", icon: "musical-notes", event: "am", session: 2 },
    { title: "Call to Order", time: "6:35 PM", detail: "Dr. Wesley Vance", icon: "megaphone", event: "am", session: 2 },
    { title: "Invocation", time: "", detail: "Jimmy Dunn", icon: "person", event: "am", session: 2 },
    { title: "Report on Enrollment", time: "", detail: "Dr. Richard Young", icon: "clipboard", event: "am", session: 2 },
    { title: "Recognition of New Pastors", time: "", detail: "Dr. Wes Fowler", icon: "people", event: "am", session: 2 },
    { title: "Special Recognition", time: "", detail: "Dr. Wes Fowler", icon: "ribbon", event: "am", session: 2 },
    { title: "Miscellaneous Business", time: "6:45 PM", detail: "Dr. Wesley Vance", icon: "clipboard", event: "am", session: 2 },
    { title: "Worship", time: "6:55 PM", detail: "Crossway Baptist with Charles Billingsley", icon: "musical-notes", event: "am", session: 2 },
    { title: "President's Address", time: "7:10 PM", detail: "Dr. Wesley Vance", icon: "mic", event: "am", session: 2, highlight: true },
    { title: "Benediction", time: "8:00 PM", detail: "Dr. Richard Young", icon: "person", event: "am", session: 2 },

    // Tuesday Morning, October 27, 2026 — Annual Meeting Session 3
    { title: "Prayer Emphasis", time: "7:45 AM", detail: "Dr. Richard Young", icon: "person", event: "am", session: 3 },
    { title: "Call to Order", time: "8:00 AM", detail: "Dr. Wesley Vance", icon: "megaphone", event: "am", session: 3 },
    { title: "Memorial Service", time: "", detail: "Brian Jump", icon: "heart", event: "am", session: 3 },
    { title: "NAMB Video", time: "8:10 AM", detail: "", icon: "videocam", event: "am", session: 3 },
    { title: "Nominating Committee Report", time: "8:13 AM", detail: "David Brown", icon: "clipboard", event: "am", session: 3 },
    { title: "Nominate New Members to Nominating Committee", time: "", detail: "Dr. Wesley Vance", icon: "clipboard", event: "am", session: 3 },
    { title: "Report from International Mission Board", time: "8:25 AM", detail: "Confirmed", icon: "clipboard", event: "am", session: 3 },
    { title: "WMU Video", time: "8:30 AM", detail: "", icon: "videocam", event: "am", session: 3 },
    { title: "First Election of Officers", time: "8:33 AM", detail: "", icon: "people", event: "am", session: 3 },
    { title: "Special Recognition", time: "8:38 AM", detail: "", icon: "ribbon", event: "am", session: 3 },
    { title: "Christian Life Commission Video", time: "8:43 AM", detail: "", icon: "videocam", event: "am", session: 3 },
    { title: "Resolutions Committee Report", time: "8:46 AM", detail: "Dr. Jonathon Woodyard", icon: "clipboard", event: "am", session: 3 },
    { title: "Executive Board Recommendations (Part 1)", time: "9:00 AM", detail: "Aaron Mick", icon: "clipboard", event: "am", session: 3 },
    { title: "CP Celebration", time: "9:15 AM", detail: "Dr. Wes Fowler", icon: "heart", event: "am", session: 3 },
    { title: "Second Election of Officers", time: "9:25 AM", detail: "", icon: "people", event: "am", session: 3 },
    { title: "MBC Affiliated Entity Reports", time: "", detail: "", icon: "business", event: "am", session: 3 },
    { title: "Missouri Baptist Foundation", time: "9:35 AM", detail: "Dr. Neil Franks", icon: "business", event: "am", session: 3 },
    { title: "Special Recognition", time: "", detail: "", icon: "ribbon", event: "am", session: 3 },
    { title: "Prayer for Missouri Baptist Foundation", time: "9:45 AM", detail: "", icon: "person", event: "am", session: 3 },
    { title: "Missouri Baptist Children's Home", time: "9:47 AM", detail: "Andy Helton", icon: "business", event: "am", session: 3 },
    { title: "Prayer for Missouri Baptist Children's Home", time: "9:57 AM", detail: "", icon: "person", event: "am", session: 3 },
    { title: "Baptist Homes & Healthcare Ministries", time: "10:00 AM", detail: "Dr. Ron Mackey", icon: "business", event: "am", session: 3 },
    { title: "Prayer for Baptist Homes & Healthcare Ministries", time: "10:10 AM", detail: "", icon: "person", event: "am", session: 3 },
    { title: "Baptism Celebration", time: "10:12 AM", detail: "Dr. Wes Fowler", icon: "heart", event: "am", session: 3 },
    { title: "SBC Seminary Report", time: "", detail: "", icon: "school", event: "am", session: 3 },
    { title: "Report from Midwestern Baptist Theological Seminary", time: "10:22 AM", detail: "Dr. Camden Pulliam", icon: "school", event: "am", session: 3 },
    { title: "Worship", time: "10:34 AM", detail: "Crossway Baptist with Charles Billingsley", icon: "musical-notes", event: "am", session: 3 },
    { title: "Guest Speaker", time: "10:50 AM", detail: "Dr. Robert Smith, Jr.", icon: "mic", event: "am", session: 3, highlight: true },
    { title: "Benediction", time: "11:35 AM", detail: "Dr. Justin Perry", icon: "person", event: "am", session: 3 },

    // Tuesday Afternoon, October 27, 2026 — Annual Meeting Session 4
    { title: "Call to Order", time: "1:00 PM", detail: "Dr. Wesley Vance", icon: "megaphone", event: "am", session: 4 },
    { title: "Invocation", time: "", detail: "Dr. Buddy Perstrope", icon: "person", event: "am", session: 4 },
    { title: "Third Election of Officers", time: "1:07 PM", detail: "", icon: "people", event: "am", session: 4 },
    { title: "Report from SBC Executive Committee", time: "1:15 PM", detail: "Dr. Jeff Iorg", icon: "clipboard", event: "am", session: 4 },
    { title: "Miscellaneous Business", time: "1:30 PM", detail: "Dr. Wesley Vance", icon: "clipboard", event: "am", session: 4 },
    { title: "Executive Board Recommendations (Part 2)", time: "1:40 PM", detail: "Dr. Wesley Vance", icon: "clipboard", event: "am", session: 4 },
    { title: "Fourth Election of Officers", time: "2:00 PM", detail: "", icon: "people", event: "am", session: 4 },
    { title: "Worship", time: "2:10 PM", detail: "Crossway Baptist", icon: "musical-notes", event: "am", session: 4 },
    { title: "Message", time: "2:25 PM", detail: "Dr. Jarrett Stephens", icon: "mic", event: "am", session: 4, highlight: true },
    { title: "Credentials Committee Report – Remainder", time: "3:10 PM", detail: "Robert Shelton", icon: "clipboard", event: "am", session: 4 },
    { title: "MBC Affiliated Entity Reports", time: "", detail: "", icon: "business", event: "am", session: 4 },
    { title: "Report from Missouri Baptist University", time: "3:22 PM", detail: "Dr. Keith Ross", icon: "school", event: "am", session: 4 },
    { title: "Prayer for Missouri Baptist University", time: "3:32 PM", detail: "", icon: "person", event: "am", session: 4 },
    { title: "Report from Southwest Baptist University", time: "3:34 PM", detail: "Dr. Jonathon Woodyard", icon: "school", event: "am", session: 4 },
    { title: "Prayer for Southwest Baptist University", time: "3:44 PM", detail: "", icon: "person", event: "am", session: 4 },
    { title: "Report from Hannibal-LaGrange University", time: "3:46 PM", detail: "Dr. Robert Matz", icon: "school", event: "am", session: 4 },
    { title: "Prayer for Hannibal-LaGrange University", time: "3:56 PM", detail: "", icon: "person", event: "am", session: 4 },
    { title: "Recognition of Outgoing Officers and Presentation of New Officers", time: "3:58 PM", detail: "Dr. Wes Fowler", icon: "ribbon", event: "am", session: 4 },
    { title: "Benediction", time: "4:00 PM", detail: "Dr. Wesley Vance", icon: "person", event: "am", session: 4 },

    // Pastors' Conference — Monday Morning, October 26, 2026 (Session 1)
    { title: "Welcome and Prayer", time: "8:30 AM", detail: "", icon: "person", event: "pc", session: 1 },
    { title: "Worship", time: "8:35 AM", detail: "First Arnold Worship Team", icon: "musical-notes", event: "pc", session: 1 },
    { title: "Intro & Sermon", time: "9:00 AM", detail: "Tommy Schmitt", icon: "mic", event: "pc", session: 1, highlight: true },
    { title: "Repentance & Invitation Worship", time: "9:50 AM", detail: "First Arnold Worship Team", icon: "musical-notes", event: "pc", session: 1 },
    { title: "Intro & Sermon", time: "10:00 AM", detail: "Dr. Brad Delaughter", icon: "mic", event: "pc", session: 1, highlight: true },
    { title: "Repentance & Invitation Worship", time: "10:50 AM", detail: "First Arnold Worship Team", icon: "musical-notes", event: "pc", session: 1 },
    { title: "Intro & Sermon", time: "11:00 AM", detail: "Martin Winslow", icon: "mic", event: "pc", session: 1, highlight: true },
    { title: "Repentance & Invitation Worship", time: "11:50 AM", detail: "First Arnold Worship Team", icon: "musical-notes", event: "pc", session: 1 },
    { title: "Lunch", time: "12:00 PM", detail: "Provided by the Missions Mobilization Group of the MBC", icon: "restaurant", event: "pc", session: 1 },

    // Pastors' Conference — Monday Afternoon, October 26, 2026 (Session 2)
    { title: "Pastor's Conference 2027 Nominations", time: "1:00 PM", detail: "", icon: "people", event: "pc", session: 2 },
    { title: "Worship", time: "1:15 PM", detail: "First Arnold Worship Team", icon: "musical-notes", event: "pc", session: 2 },
    { title: "Intro & Sermon", time: "1:30 PM", detail: "Rob Gion Jr.", icon: "mic", event: "pc", session: 2, highlight: true },
    { title: "Repentance, Invitation & Closing Worship", time: "2:15 PM", detail: "First Arnold Worship Team", icon: "musical-notes", event: "pc", session: 2 },
    { title: "Closing Prayer", time: "2:30 PM", detail: "", icon: "person", event: "pc", session: 2 }
];
