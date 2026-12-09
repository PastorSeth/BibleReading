# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS with no build step or dependencies, installable as a PWA and hosted on GitHub Pages. Optional accounts sync through Firebase (Google) on its free plan, moved from a Google Sheet on 2026-12-07 so the app can grow (see docs/specs/2026-12-07-firebase-backend.md; the original design is docs/specs/2026-11-26-reading-plan-app-design.md).

## Users

- **Primary: the general public.** Anyone who finds the app, including strangers who've never met Seth, reading on their own phone at their own time. Seth plans to promote it widely (confirmed by Seth 2026-12-07), so it must make sense to someone who opens it with no explanation, and costs and free-plan limits matter.
- **Where it started:** Seth (a pastor) and his wife, each reading on their own phone and wanting to see each other's progress, then friends, family and church members he shared the link with.
- **People who've struggled with reading plans before.** Seth made the M260 after struggling, with ADHD, to find a plan that worked (see the About page). Short readings, a steady weekday pace and weekends to catch up are the point of the plan, not side details. (Confirmed by Seth 2026-12-07.)
- **Church members and small groups** reading the same plan together, who can add each other as reading partners. (Confirmed by Seth 2026-12-07.)
- **Small-group leaders (being explored, not committed; Seth 2026-12-09).** A leader adds 10–20 students as partners, and each student adds the leader plus a friend or two. Whether the app grows tools for this is undecided; Firestore's free-plan reads decide how far it can go (see Capabilities and Constraints).

They use it once or twice a day with a **physical Bible open**: glance at today's references, read on paper, come back and check them off.

## Product Purpose

A companion to one reading plan, **the M260**, Seth's own plan. It combines the M'Cheyne plan's structure (reading from different parts of the Bible each day) with the steady pace and outline of the F260 plan from Replicate Ministries. Each weekday has three short readings: 260 days and 780 readings a year.

- **New Testament** (Foundations NT260): every chapter, one a day, in roughly the order things happened and were written, with Acts woven in among the letters. One Gospel each quarter: Luke in January, Mark in May, John in September, and Matthew to finish the year.
- **Old Testament** (the F260 selection): about a chapter a day through the Old Testament story in the order it happened, Genesis to Malachi, with some chapters and books left out to keep that pace.
- **Psalms** on Mon/Wed/Fri (all 150 in order, Psalm 119 in seven parts) and **Proverbs** on Tue/Thu (the whole book in 104 short readings of about nine verses).

The plan's weekly memory verse was removed at Seth's request on 2026-11-26. Weekends are left open for catching up or rest. The same plan restarts every year on the first Monday of January, and each year keeps its own checkmarks (decided by Seth 2026-11-26). Before a year starts, the app shows a countdown. 2026 runs as a practice year (Monday, January 5, 2026 to Friday, January 1, 2027); the first real year is 2027 (Monday, January 4 to Friday, December 31).

Success is people reading their Bibles, not time spent in the app.

## Positioning

It isn't a Bible app and doesn't show scripture text. It tells you what to open your own Bible to today, remembers what you've read, and lets a reading partner see your checkmarks. Online passage links are deliberately quiet and can be turned off. Optional book introductions give background on a book (who wrote it, when, and why), never the passage itself.

The plan was made by someone who couldn't stick with other plans, and the app follows from that: short readings, weekdays only, weekends to catch up, and no guilt about falling behind.

## Operating Context

- Phone first, often next to an open printed Bible, at any time of day.
- Reading partners (mutual, by username) see each other's checkmarks.
- Being behind is normal: catch-up happens on weekends.
- Some readers keep the plan on paper too: Extras has a printable plan that fits a year on two pages.
- Readers who journal can follow the HEAR or MAPS pages in Extras with a notebook.

## Capabilities and Constraints

- Works fully with no account. Checkmarks are saved on the phone.
- Optional account: "Continue with Google" comes first (it signs in or makes the account); an email and password wait behind "Use email instead". Then pick a unique username (the only thing partners see). Forgotten passwords reset by email. Firebase started fresh (nothing copied from the old Google Sheet); checkmarks already on a phone come along when its owner signs in.
- Five tabs, with Today in the middle: Extras, Week, Today, Plan, Account.
- **Today:** the day's three readings to tick. With two or more partners, name tabs pick whose week sits beside yours. On weekends, this week's missed readings, grouped by reading, and a small "Great job! You're all caught up!" card once the week is done. An install prompt (an Android button, iPhone instructions).
- **Catch up:** missed readings, newest week first.
- **Week:** any week of the plan, one at a time, with previous and next arrows.
- **Plan:** "The M260 Plan", all 52 weeks, with a year switch for looking back.
- **Extras:** About this reading plan (Seth's own description of the M260), Printable plan ("M260 <year> Bible Reading Plan", a year on two pages), HEAR Method and MAPS Method for Bible Study (written in our own words, with their sources credited and linked), The Gospel (the gospel bridge from the First Ten Days study, Day 5), Book introductions (all 66 books), and Share this app with a friend.
- **Account and settings:** sign in or sign up; reading partners (add, reorder, and a Partner requests page with Dismiss); and settings: Hide how far behind I am (on by default; hides only the weekday catch-up line), New Testament only, Show links to read online (with, under it, Open them in the YouVersion Bible App), Turn on book introductions (experimental), and Catch me up (marks every reading before today as read).
- **Book introductions (added 2026-12-08):** here to stay; what's experimental is their content and format, which Seth is still trying out (confirmed by Seth 2026-12-09). The setting is off by default; turned on, it puts an info button on each New and Old Testament reading (on the weekend catch-up list, one per book on the track heading; never on the Week view). Each book page opens with four quick facts and an overview, with a way back right under them; the full introduction folds shut under "Go deeper". The text is the Tyndale Open Study Notes (CC BY-SA 4.0): every page carries the credit and the changes made, and adapted text stays under that license.
- **Finishing a week:** ticking a week's last reading plays a small celebration: squares, dashes or outlines in the reading inks burst from the box you ticked, then a slip above the tab bar says "Week 12, read." while its squares do a trick. Each half is picked at random (156 pairs, neither half repeating), about three seconds in all, never over the whole screen. Once per week; if the week was finished another way, it plays when the weekend card first shows.
- **Finishing the year:** a full-screen celebration, "You finished the M260 plan!", that replays your year as a cross, with fireworks.
- Online links are ref.ly short links. On iPhone they open Logos or the Biblia app, otherwise Biblia.com in the reader's preferred Bible (ESV if not signed in). On Android they try the Logos app first, then fall back to ref.ly. With "Open them in the YouVersion Bible App" on, they're bible.com links in the NIV instead, which open the Bible App on iPhone and Android when it's installed (bible.com otherwise); a reading that runs into the next chapter links to the chapter it starts in.
- Must cost $0 to run, and work offline and on iPhone and Android.
- Firebase's free plan stops hard at its daily limits (50,000 reads a day), and every partner link costs reads on each refresh, so partner, sync and refresh changes are weighed against reads. Seth cut a refresh's reads on 2026-12-08 (a reader with three partners: 8; a leader of 15: 32). A per-group summary document, which would let a leader read a whole group at once, is designed but not built (docs/specs/2026-12-07-firebase-backend.md, "Read costs now" and "Not built yet").

## Brand Commitments

The app is called **Daily Together Bible App** (confirmed by Seth 2026-12-07; its Firebase project is "dailytogetherbibleapp", and a .bible domain is planned). On screen the short name is the wordmark Daily*Together* ("Together" in italics, no space: the italic separates the words). In plain text, where italics can't show, it's written with a space: **Daily Together** (the home-screen label) and **Daily Together Bible App** (the browser tab title, the install name and the share title). Web addresses and the Firebase project have no space. Renamed in the app 2026-12-07. The plan it follows is **the M260** (on the Plan tab, "The M260 Plan"; printed, "M260 <year> Bible Reading Plan"). Nothing else is committed.

## Evidence on Hand

- The real plan data in readings.js (every reading for 52 weeks).
- Seth's own description of the M260 and why it was made, on the About page (renderAbout in app.js).
- The Gospel page's words and hand-drawn bridge in gospel.js, from the First Ten Days study.
- The HEAR and MAPS pages in app.js, written after their credited sources.
- Introductions to all 66 books in intros/ (one file per book), built from the Tyndale Open Study Notes by tools/build-intros.js.

There are no testimonials, user counts or endorsements, so none may be invented.

## Product Principles

1. The physical Bible is the main event. The app points to it and then gets out of the way.
2. Celebrate finishing; never punish falling behind. A caught-up week or a finished year gets a celebration, but there are no streaks, badges, red warnings or guilt, and how far behind you are is hidden by default.
3. Optional everything: no account, name or setup is required to read today's passages.
4. Two people reading apart should still feel they're reading together.
5. It's not churchy or ornate: no stained glass, scrolls, parchment or calligraphy.

## Accessibility & Inclusion

Standard text sizes are fine (confirmed). Bible references stay large and easy to glance at. Meet WCAG AA contrast, including the quiet link icon (at least 3:1).
