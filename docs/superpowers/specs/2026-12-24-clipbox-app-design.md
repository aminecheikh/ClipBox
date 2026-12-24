# ClipBox app, version one: design

Status: approved by the developer on 2026-12-24, with two changes included below:
visitors see the characters without names, and trips can get a confirmed date.
Later that day the developer changed the first one: the villa is only for people who
are signed in, visitors see the characters around the logo and find themselves, and
all characters are there before anyone has an account. Details for
step 2 were added with its plan, `2026-12-24-people-and-villa.md`.

## Why

A group of about 13 friends lives in many countries and wants to meet again.
Chat is a bad place to find dates and compare ideas. ClipBox gives the group one
cheerful place where everyone has a pixel character, anyone can propose a trip,
and people join by marking the days they are free.

It works if a friend can open their link on a phone, join a trip and mark their
days without asking anyone how.

## Goals

- Each friend signs in with an email and a password, and has a character.
- The first screen after signing in is the villa, with everyone in it doing things.
- Anyone signed in can propose a trip. Others join it like an event.
- A calendar of whole days shows when most people on a trip are free.
- Each trip has its own scene, drawn from its place and month.
- A trip gets a confirmed date once everyone on it agrees or the owner confirms.
- It costs nothing to run and is awake whenever somebody opens it.
- New features can be added without rewriting old ones.

## Not in version one

- Photo albums and collages.
- Changing clothes, and characters with personalities who hold conversations.
- The drawing tool and more settings. Both are planned, see "Room to grow".
- Notifications, emails and chat. Emails about a confirmed date may follow, see
  "Room to grow".

## Must not happen

- A vote between trips. Trips are events to join, and the app never picks a winner.
  Agreeing on the date of one trip is separate.
- Example trips in the real app. It starts empty and the group fills it.
- Hours or time slots. Days are the smallest unit.
- Friends' names, emails, jokes or likenesses in this public repo.
- A joke that hides a button, a date or an error.

## Approaches

1. **Cloudflare for everything (picked).** Workers runs the site and the API, D1
   is the database. One service, no sleeping found in its terms or docs, and the
   database can be rewound 7 days. We build the login ourselves.
2. **Supabase.** Login is ready-made, but free projects pause when quiet, and its
   own emails only reach the project's team.
3. **Neon with a separate host.** Good database that wakes by itself. Its own
   login does not yet support a separate site and server, so we would build the
   login anyway and run two services. This is the fallback for the database.

Twelve other services were checked on 2026-12-24 and ruled out for sleeping,
shutting down, needing a card, or offering less.

## What people see

### A visitor without an account

The CLIPBOX towels from the villa as the logo, with all characters around them in a
random order. No names, no lines and no villa. You tap yourself, type your name, and
get the email and password form. The page does not say whether the name or character
is right until the password is checked, so strangers cannot try out names.

### First visit

1. The owner picks the friend's character, types their email and sends the personal
   link in a private chat.
2. The friend opens it and finds themselves among the characters, then types their
   name. Another character is told that the link is not for them, so a link that
   reached the wrong person is not used by accident.
3. They type a password twice, or tap "Suggest one" for four random words.
4. They land in the villa, signed in on that device.

A forgotten password works the same way, with a new link from the owner. Someone who
knows their password changes it under "My character", by typing the old one first.
That signs out their other devices.

### Villa

The approved prototype: the whole scene on a wide screen, a close-up on a phone,
characters who change activity, and speech bubbles. "Trips" opens the trips.
"My character" lets people change their own name, lines and password. All
characters are in the villa from the start, also those without an account. It has
room for 20.

### Trips

- An empty state with the waiting cat, then one moving scene per trip.
- "Propose a trip" takes a place and month in plain words, such as "December in
  Tallinn" or "a villa in Portugal on the river". It also takes an optional name,
  a scene (plane, road trip, walk, campfire), the months and the number of days.
- A trip page shows the scene with everyone who joined, usual weather, the best
  dates, who cannot make them, and the calendar.
- Joining puts your character in the scene and opens the calendar for editing.
- You mark single days, a week or a month. Changes save by themselves, and the
  page says "Saved" or offers "Try again".

### Confirming a date

1. The proposer or the owner picks dates on the trip page. The best dates are
   filled in.
2. Everyone on the trip sees "Works for me" next to those dates.
3. The date is confirmed when everyone on the trip has agreed and there are at least
   two of them, or as soon as the owner confirms it.
4. The trip then shows its date, and "Add to my calendar" gives a calendar file that
   works on iPhone, Android and computers, plus a Google Calendar link.

Picking other dates clears the agreements and the confirmation. Someone who joins
after the confirmation does not undo it. Leaving can complete the agreement of the
others.

### Owner page

A list of all characters. The owner connects one to an email, which makes the account
and its link, makes a new link, corrects names and lines, and adds a character.
Removing an account ends its sessions and deletes its free days after a confirmation,
and the character stays for the next invitation. A character without an account can be
deleted. Trips the person proposed stay and pass to the owner.

## Rules

| Action | Who |
|---|---|
| See the characters without names | Everyone |
| See the villa, names, lines, trips and free days | Anyone signed in |
| Propose, join or leave a trip | Anyone signed in |
| Mark free days | Only for yourself |
| Change a name and lines | Yourself, or the owner |
| Change a password | Yourself, with the old one |
| Change or delete a trip, pick its dates | Its proposer, or the owner |
| Agree to the dates | Anyone on that trip, for themselves |
| Confirm the dates without everyone | The owner |
| Add or remove people, make links | The owner, but not for an owner's account |

- Free days belong to a person, not to a trip. Mark them once and they count for
  every trip you join. Trips only show the days of people who joined.
- A day is a plain calendar date without a time zone.
- Best dates are the run of the trip's length, inside its months, on which the
  most joined people are free every day. The earliest run wins a tie. Nobody free
  for a whole run means the page says so.
- The scene uses the month of the best dates, or the first month without any.
- A trip lasts 1 to 60 days, starts within the next 18 months and spans at most 12
  months. Trips whose last month is over move below the others.

## Login

The free plan allows 10 ms of computing per request, too little for safe password
hashing. So the browser does the slow part:

1. The browser runs PBKDF2-SHA256 with 600,000 rounds on the password. The salt is
   `clipbox|v1|` plus the email in lower case.
2. It sends the result over HTTPS. The server combines it with a random salt per
   person, hashes it once with SHA-256, and compares in constant time.
3. The server creates a random 256-bit session token and sets it as a `__Host-`
   cookie with HttpOnly, Secure and SameSite=Lax.

Rules that go with it:

- **Links** hold a random token after the `#`, so it stays out of server logs. The
  database stores only its hash. A link works for 24 hours and once. Opening it
  changes nothing, only the button does, because chat apps open links for previews.
  A new link cancels older ones. Setting a password ends that person's other
  sessions.
- **Sessions** end after 90 days without a visit, and after one year in any case.
  The database stores only the token's hash. Signing out deletes the session.
- **Wrong passwords:** after 5 in a row the account waits one minute, doubling up
  to one hour. A new link clears the wait. Devices already signed in are not
  affected. Unknown emails get the same answers.
- **Too many tries from one network** are refused for a minute, before anything is
  saved. The limit is 10 a minute per IPv4 address or IPv6 /64 block. Cloudflare
  counts roughly and per location, so this slows a flood but cannot stop a stubborn
  one from using up the free daily limits.
- **Forged requests:** every change must be JSON and come from our own address,
  checked with `Sec-Fetch-Site` and `Origin`. Hono's own check skips JSON, so this
  is a small piece of our own.
- **Passwords** need at least 12 characters and may not be on a short list of
  common ones. The browser checks this, since the server never sees the password.
  NIST recommends 15, and the suggested four words are longer than that.
- **The owner** uses a long random password, because that account can reset others.
  A local command creates the owner account.
- The value the browser sends is as good as a password here. It is never logged.

## How it is built

One TypeScript project, deployed as one Worker, so the site and API share an
address and cookies stay simple.

- **Pages:** React with Vite. **API:** Hono under `/api`. **Checks on input:** Zod
  schemas shared by both sides.
- **Scenes:** plain canvas code that knows nothing about React or the network. It
  gets data and a clock, and draws.
- **Database:** D1 with SQL migrations. SQL lives only in each feature's `store`
  file, with prepared statements. That keeps a move to another database contained.

```
src/shared/    dates, best dates, permissions, input schemas
src/server/    auth/  people/  trips/  days/   (routes and store for each)
src/client/    pages and forms, one folder per feature
src/scenes/    characters, villa, trip scenes, places
migrations/
```

Features talk to each other through exported functions, never through another
feature's tables or files.

### Data

| Table | Holds |
|---|---|
| `people` | email, name, role, password salt and hash |
| `characters` | name, look, lines, account if there is one |
| `links` | token hash, person, expiry, used time |
| `sessions` | token hash, person, created, last visit |
| `sign_in_attempts` | hash of the email, count, blocked until |
| `trips` | name, scene, first and last month, days, place facts, proposer, picked first day, confirmed time |
| `trip_people` | trip, person, joined time, first day agreed to |
| `free_days` | person, date |
| `scene_words` | words painted in a scene, such as the sign over the hot tub |

A look is data: hair, colours, clothes and marks from a fixed set of parts. The
repo holds the parts and made-up people. The real characters are loaded into the
database from the developer's private file with a local command. A character added on
the website gets a made-up starter look. A habit, such as climbing the roof, and the
group's own words are data too, so the code tells nobody who they belong to.

### Places and weather

The proposer's browser asks Open-Meteo for the town, heights and three years of
weather. Free limits count per internet address, and Workers share theirs with
strangers, so the browser is the safer place to ask. The server checks the shape
and size of the facts and stores them with the trip. Nobody else's browser needs to
ask again. Only the place is sent, never names or days. If the service fails, the
trip is created with a standard scene. Pages with these facts link to Open-Meteo,
as its licence requires.

### When something goes wrong

- Reading fails: a plain message and "Try again". The scene stays.
- Saving days fails: the marks stay on screen, marked as not saved, and are retried.
- Signed out in the middle: sign in again and return to the same page.
- An invalid or expired link says so and tells the friend to ask for a new one.

### Private data

- Search engines are asked not to list the site.
- The font is served from our own site, not from Google. Names in scripts the pixel
  font lacks use a readable fallback.
- Backups: `npm run backup` exports the database to a folder outside the repo. It
  runs before every migration and weekly while the app is in use.

## Phones and accessibility

- iPhones from iOS 15.4 and Android browsers from recent years.
- Tap targets of about 40 px or more, text fields that do not zoom, no sideways
  scrolling at 360 px.
- Every scene has a text list of who is there. Everything works with a keyboard.
- Reduced motion stops walking, drifting and falling snow.

## Testing

- Test-first for dates, best dates, confirming, calendar files, permissions, login,
  links and all saving. At least 80% coverage, with scenes left out and checked by
  eye.
- API tests run in Cloudflare's local runtime with a real local D1.
- Browser tests in Chromium and WebKit cover: use a link, sign in, propose a trip,
  join, mark days, and see the best dates.
- `package.json` defines `typecheck`, `lint` and `test`, including the hook tests.

## Order of work

Each step ends with something that works online, in its own small pull requests.

1. **Login, online.** Project setup, the owner command, links, passwords, sessions
   and a plain "Hello" page. **Gate:** 200 sign-ins in a row on the real free plan
   without a computing-limit error, and a sign-in on a real iPhone and a real
   Android phone. If it fails, stop and choose between a different login and a
   different host before building more.
2. **People and the villa.** Characters from the database, the scene, "My
   character" and the owner page.
3. **Trips.** Proposing, joining, the calendar, best dates and trip scenes.
4. **Confirming a date.** Picking dates, agreeing, the owner's confirmation and the
   calendar file.
5. **Invite the group.** A last check on real phones, then everyone gets their link. The
   developer confirmed on 2026-12-24 that all friends agree to their characters.

## Room to grow

- **Emails about a confirmed date:** Cloudflare's free plan only sends to addresses
  verified in the account, and other services want a domain of our own. The calendar
  file covers the need for free. Emails can be added if the group gets a domain.
- **Drawing tool and settings:** a setting becomes a stored blueprint with objects
  that can be moved and resized. The villa is the first one, so the scene code takes
  its layout as data from the start.
- **Outfits:** already possible in the data, since a look is a list of parts.
- **Photos:** need file storage. Cloudflare's asked a developer for payment details
  in October 2026, so this gets its own decision.

## Checks during the build

- **Computing limit, checked on 2026-12-24:** 200 of 200 sign-ins in a row worked on
  the free plan. The log showed computing time for 83 of them: middle 3 ms, 95% at
  4 ms or less, highest 12 ms. No request was stopped.
- **Rate limiter, checked on 2026-12-24:** the free plan accepts it. Of 120 tries in
  one minute from one address, 19 got through.
- Still open from the gate: a sign-in on a real iPhone and a real Android phone.
- Free limits again before launch. On 2026-12-24 they were 100,000 requests a day,
  500 MB per database and 100,000 written rows a day.

## Left to the builder

File names inside features, component structure, the small libraries for routing and
tests, and exact wording that follows the tone in `CLAUDE.md`.
