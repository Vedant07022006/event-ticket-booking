 # Prompt template: building a frontend feature test-first

## Context
I am building the frontend of the "Event Ticket Booking System" TDD kata:
React (Vite, TypeScript), Tailwind CSS, React Router, Vitest and React Testing
Library. The backend REST API already exists (JWT auth, events, search,
bookings). Rules: tests first where practical, small commits, clean and
reusable components, and an AI co-author trailer on every AI-assisted commit.
The UI must be responsive and visually appealing, with HTML5, CSS3 and Tailwind.

## Task
Implement the feature: <FEATURE NAME, e.g. "event dashboard with search and filters">

Requirements:
- <user-visible rule 1 from the assignment>
- <user-visible rule 2>
- <user-visible rule 3>

API it uses:
- <method and path, request body, response shape, error cases>

## What I want, in this order
1. **User flow check.** List who uses it (user or admin), each screen or state,
   and the edge cases: loading, empty list, API error, expired token, sold-out
   event, event already started, double clicks.
2. **Design and alternatives.** Propose the page and component structure,
   where state lives, and how data is fetched. Give at least two approaches
   (for example "local state and fetch" vs "a data-fetching library"), compare
   them on simplicity, correctness and risk, and recommend one with the reason.
3. **Test plan.** List the tests to write, grouped by behaviour: what the user
   sees, what they click, what the component sends to the API, and how it
   shows errors. Mock the API layer, not the components.
4. **Red.** Write the failing tests. Tell me the exact failure I should see
   and what a wrong kind of failure would look like (compile error, empty suite).
5. **Green.** Write the smallest components, hooks and API functions that pass,
   one file at a time, as complete files. Explain any non-obvious line.
6. **Refactor.** Point out duplication, oversized components, unclear names
   and styling that should become shared. Change them without changing
   behaviour, and re-run the tests.
7. **Production check.** Review for: responsive layout at phone, tablet and
   desktop widths, accessibility (labels, keyboard use, focus, contrast),
   loading and error states, safe token storage and logout, protected and
   admin-only routes, no secrets in code, and what is still missing.

## Working rules
- One step at a time. Wait for my output (test results or a screenshot)
  before the next step.
- Never write a component before its failing test is committed, except pure
  styling, which I will review by looking at it.
- Say clearly what you have not run or looked at yourself.
- Give me a commit message for each step, ending with a blank line and:
  Co-authored-by: Claude <AI@users.noreply.github.com>