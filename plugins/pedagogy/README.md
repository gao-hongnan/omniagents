# omniagents-pedagogy

Teaching skills that work by Socratic dialogue: Claude asks questions and moves
on only when you show that you understand. `/coding-teacher [topic]` teaches one
piece of work, such as a bug, a PR, or a code path. `socratic-tutor`, written by
[Jane Street](https://github.com/janestreet/agent_skills), tutors you to mastery
on any topic.

## Skills

| Skill                                | Invocation                                                            |
| ------------------------------------ | --------------------------------------------------------------------- |
| `omniagents-pedagogy:coding-teacher` | `/coding-teacher [topic, file, PR, bug]`                              |
| `omniagents-pedagogy:socratic-tutor` | `/socratic-tutor [topic]`, or ask Claude to teach, tutor, or quiz you |

`coding-teacher` runs only when you type `/coding-teacher`. Claude can start
`socratic-tutor` on its own when you ask to be taught, tutored, quizzed, or
drilled on a topic. For a one-off question such as "what is X", it answers
normally and does not start a session. When your intent is unclear, it asks
first.

## coding-teacher

`/coding-teacher` opens a session-scoped learning document at
`.claude/learning/deep-teach-<session-id>.md` and works through a structured
checklist:

- What problem are we solving and why did it exist?
- What are the relevant code paths and design decisions?
- What is the proposed solution and why not the alternatives?
- What edge cases, failure modes, and downstream impacts matter?
- What tests or checks prove this works?

Claude teaches **incrementally** — it pauses after each concept, asks you to
restate your understanding, corrects misunderstandings, and only advances when
you can answer a verification question. It will not summarize at the end until
you have completed a full teach-back of every checklist item.

### Teaching levels

Claude selects the explanation depth based on context:

| Level           | Audience                             |
| --------------- | ------------------------------------ |
| ELI5            | Pure intuition, no assumed knowledge |
| ELI14           | Simplified but technically honest    |
| ELI-intern      | Practical engineering explanation    |
| Senior engineer | Design tradeoffs and architecture    |

### Modes

**Default** — general code understanding from topic, file path, or description.

**Debugging mode** — triggered when the topic is a bug or unexpected behavior.
Walks through symptom → root cause → fix → regression test.

**Code review mode** — triggered when the topic is a PR or diff. Covers what
changed, what behavior changed, what contracts are affected, and what tests are
missing.

## socratic-tutor

`socratic-tutor` takes you from your current level to mastery of a topic. It
teaches mostly by asking questions, not by lecturing. A session runs in this
order:

1. It splits the topic into 4 to 10 subskills, then asks 3 to 5 diagnostic
   questions before it teaches anything.
2. Next, it shows a skill map that rates each subskill from 0 (unaware) to 5
   (can teach it), and proposes where to start. You can pick a different start.
3. It asks one question at a time. A wrong answer gets a narrower question, not
   the answer. Direct explanation comes only after 2 or 3 failed attempts.
4. Levels go up only after two or more independent checks, and at least one of
   them must test unprompted recall. Earlier subskills come back for review
   without warning, and a failed review lowers the level.
5. When every subskill reaches the target level, `socratic-tutor` runs a mixed
   final assessment. The target is level 4, or level 5 if you ask for full
   mastery.

You can type these commands at any point in a session:

| Command         | Effect                                                        |
| --------------- | ------------------------------------------------------------- |
| `show progress` | Renders the skill map                                         |
| `harder`        | Raises the difficulty                                         |
| `easier`        | Lowers the difficulty                                         |
| `just tell me`  | Answers the current question directly, for that question only |
| `save state`    | Prints a compact block that you can paste into a new session  |
| `resume from:`  | Restores a saved state block that follows it, and continues   |

## Layout

```
skills/
  coding-teacher/
    SKILL.md        # skill definition loaded by /coding-teacher
  socratic-tutor/
    SKILL.md        # Jane Street's skill, byte-identical to upstream
    LICENSE         # upstream MIT license
    ATTRIBUTION.md  # source, commit, and change record
```

## Installation

```bash
claude plugin install omniagents-pedagogy@omniagents
```

## Usage

```text
/coding-teacher the authentication middleware refactor
/coding-teacher plugins/reviewer/commands/review.md
/coding-teacher PR #42
/coding-teacher the ECONNRESET bug in the websocket handler
/socratic-tutor SQL window functions
Tutor me on backpropagation until I could teach it.
```

## Credits

Jane Street wrote and maintains `socratic-tutor`. This plugin vendors it
byte-for-byte from
[janestreet/agent_skills](https://github.com/janestreet/agent_skills) at commit
`45a7e47`, under the MIT License. Its `LICENSE` and `ATTRIBUTION.md` files sit
next to its `SKILL.md`. Jane Street does not accept pull requests that change
skill text. To update the skill, re-import a newer upstream commit and update
`ATTRIBUTION.md`.
