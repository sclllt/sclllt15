/* Conference facts for the studio. When the studio is built into the site, build.mjs rewrites this file from src/data/site.json. */
(typeof window !== 'undefined' ? window : globalThis).SITE = {
 "name": "SCLLLT15",
 "fullName": "The 15th Student Conference on Language, Linguistics, Literature & Translation",
 "tagline": "Where ideas become language.",
 "department": "Department of English and Translation",
 "college": "College of Arts & Social Sciences",
 "university": "Sultan Qaboos University",
 "city": "Muscat, Oman",
 "email": "sclllt@squ.edu.om",
 "instagram": "sclllt.engl",
 "hashtag": "#SCLLLT15",
 "siteUrl": "",
 "submitUrl": "",
 "submitNote": "The submission form link goes here. Until it is added, the Submit buttons point to the email address.",
 "timezone": "+04:00",
 "dates": [
  {
   "id": "deadline",
   "date": "2027-01-12",
   "endOfDay": true,
   "label": "Abstract deadline",
   "short": "Abstracts close",
   "detail": "Last day to send your 250-word abstract, or your final creative writing piece."
  },
  {
   "id": "notice",
   "date": "2027-01-28",
   "label": "Notification of acceptance",
   "short": "Decisions out",
   "detail": "The committee lets every author know whether their work was accepted."
  },
  {
   "id": "conference",
   "date": "2027-03-16",
   "label": "Conference day",
   "short": "SCLLLT15",
   "detail": "A full day of talks, posters and keynotes at the College of Arts & Social Sciences, SQU."
  }
 ],
 "departmentShort": "English and Translation",
 "timelineStart": "2026-12-05"
};
(typeof window !== 'undefined' ? window : globalThis).PROGRAMME = {
  "published": false,
  "publishNote": "It will appear here once accepted papers and posters have been scheduled.",
  "rooms": [],
  "sessions": [],
  "_howTo": "Set published to true and add sessions like: {\"id\":\"s1\",\"start\":\"09:00\",\"end\":\"09:20\",\"type\":\"ceremony|keynote|paper|poster|break\",\"title\":\"...\",\"theme\":\"Linguistics\",\"room\":\"...\",\"people\":\"...\"}. Times are Muscat time on 16 March 2027."
};
