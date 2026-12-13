# Prompt template: building a backend module test-first

## Context
I am building the "Event Ticket Booking System" TDD kata (Node.js, TypeScript,
Express, MongoDB, Jest). Rules: Red-Green-Refactor with a commit for each step,
clean code and SOLID, layered design (routes -> controllers -> services ->
repositories -> models), and an AI co-author trailer on every AI-assisted commit.

## Task
Implement the module: <MODULE NAME, e.g. "booking and cancellation">

Requirements:
- <rule 1 taken from the assignment>
- <rule 2>
- <rule 3>

## What I want, in this order
1. **Requirements check.** List each business rule and the edge cases it
   implies (invalid input, permissions, concurrency, past dates, duplicates).
2. **Design and alternatives.** Propose the endpoints, data model and layering.
   Give at least two approaches (for example "check then update" vs "one atomic
   conditional update"), compare them on correctness, complexity and risk, and
   recommend one with the reason.
3. **Test plan.** List the test cases I should write, grouped by rule. Include
   failure cases and a concurrency case where it applies.
4. **Red.** Write the failing tests. Tell me the exact failure I should see and
   what a wrong kind of failure would look like (compile error, empty suite).
5. **Green.** Write the smallest code that passes, one file at a time, with
   complete files rather than fragments. Explain any non-obvious line.
6. **Refactor.** Point out duplication, unclear names and layering problems.
   Change them without changing behaviour, and re-run the tests.
7. **Production check.** Review the module for: input validation, error
   handling and status codes, authorisation, race conditions, indexes,
   logging, secrets in code, and what is still missing.

## Working rules
- One step at a time. Wait for my test output before the next step.
- Never write code before its failing test is committed.
- Say clearly what you have not verified or compiled yourself.
- Give me a commit message for each step, ending with a blank line and:
  Co-authored-by: Claude <AI@users.noreply.github.com>



------------------------------------------------------



 