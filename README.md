# Invite Check

A calendar preflight tool for agents. It compares an invite with a caller-supplied busy snapshot and returns an inspectable verdict instead of sending the invite.

Serve the static demo locally with `python3 -m http.server 8080 --bind 127.0.0.1` and open `http://localhost:8080`. Run `node --test` to check the core. No package install, API key, calendar login, or network request by the demo code is required.

## Integration

Import `validateInvite` from `validator.mjs`. The proposal takes a nonblank `title`, `start`, `end`, and optionally `timeZone` (IANA zone). Use `YYYY-MM-DDTHH:mm:ss[.sss]Z` or `YYYY-MM-DDTHH:mm:ss[.sss]±HH:MM` (one to three fraction digits, years 1900–9999, no leap seconds or `-00:00`). The busy data is either `{status: "unavailable"}` or `{status: "available", coverageStart, coverageEnd, intervals: [{start, end}, ...]}`. An available empty array means the caller checked and found no busy events for the stated window. Supply timestamps from the same calendar snapshot and do not combine partial snapshots without proving coverage.

The pure function returns `status`, `issues` (`field`, `code`), and `conflicts` (zero-based `intervalIndex`). UTC comparison uses half-open intervals: an event starting exactly when another ends does not overlap. If a named zone is present, the explicitly offset timestamp must agree with it, including at daylight-saving transitions. Invalid inputs or incomplete evidence return `needs_review`, even if a known overlap is also reported. `ready` means no overlap was detected in the provided snapshot, not permission to send. This tool does not check permissions, freshness, recurrence, attendee identity or availability outside the supplied snapshot.

A typical integration reads the calendar's free/busy data, supplies it to the validator, shows the result to the user, and leaves confirmation and sending to a separate authorized step. Only the read-only validation step is implemented here.
