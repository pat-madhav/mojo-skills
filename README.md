# mojo-skills

mojo-skills is a small collection of **agent skills**. An agent skill is a folder of written instructions, plus any files those instructions need, that an AI assistant (such as Claude) reads before it does a particular kind of job. With the skill installed, you ask for the job in plain words, and the assistant follows the skill's method instead of improvising.

There are two skills:

| Skill | In one line |
|---|---|
| [interactive-html-doc](#interactive-html-doc) | Turns large, hard-to-read material into one clear, interactive web page with flowcharts you can explore. |
| [review-pane](#review-pane) | Adds a small review panel to a prototype web page so changes can be approved or rejected one at a time, in place. |

Both skills are free to use under the MIT licence.

## Install

### Claude Code

Claude Code is Anthropic's coding assistant for the terminal and code editors. Run these two commands inside it:

```
/plugin marketplace add pat-madhav/mojo-skills
/plugin install mojo-skills@mojo
```

This installs both skills. To get new releases, run `/plugin marketplace update mojo`, or turn on auto-update for the `mojo` marketplace in the `/plugin` menu.

### claude.ai (upload)

On claude.ai you add a skill by uploading it as a ZIP file:

1. On the [GitHub page](https://github.com/pat-madhav/mojo-skills), choose **Code → Download ZIP**, and unzip it.
2. Find the folder of the skill you want (named `interactive-html-doc` or `review-pane`) and make a ZIP of that one folder.
3. In claude.ai, open **Settings**, find **Skills**, and upload the ZIP. Repeat for the other skill if you want both.

**An uploaded copy does not update itself.** When a new release comes out, download and upload the skill again. Pages made with the skill load their styles and behaviour from the internet (see the loading modes below), so they can still pick up fixes even while the uploaded instructions stay as they were.

### Other assistants

The skills are tool-neutral: any assistant that reads skills can use them.

| Assistant | Install |
|---|---|
| Codex | `codex plugin marketplace add pat-madhav/mojo-skills`, then `codex plugin add mojo-skills@mojo` |
| GitHub Copilot (command line) | `copilot plugin marketplace add pat-madhav/mojo-skills`, then `copilot plugin install mojo-skills@mojo` |
| Gemini CLI | `gemini skills install https://github.com/pat-madhav/mojo-skills.git --path skills` |
| Cursor, Windsurf, opencode, Amp and others | `npx skills@latest add pat-madhav/mojo-skills` (copies the skills into your project so you can edit them) |

---

## interactive-html-doc

### What it's for

Turning large, hard-to-read material into one clear, interactive document. The material can be a legacy codebase (old software still in use), a code or architecture review, a workflow, a plan or a report. The result is a single web page with sections you can fold away and flowcharts you can explore: hover over a box for a summary, click it for details, follow a path through the system.

### Features

| Feature | What the reader gets |
|---|---|
| Sticky section bar | A row of section links that stays at the top and shows where you are. |
| Collapsible sections and cards | Fold anything down to its heading; one button folds or opens a whole group, and the page remembers what you folded. |
| Interactive diagrams | Flowcharts, architecture maps and timelines built from data. Hover for a summary, click for a details drawer with notes, trace a flow through the system. |
| Expand to full screen | Every diagram sits at the page's reading width with an **Expand** button. Expanded, it fills the screen and everything still works. **Collapse** or the Esc key brings it back. |
| Decision dashboard (optional) | For pages that end in a decision: a strip of key numbers, one main chart, up to two supporting charts and a short table. Every chart states its takeaway, shows values on hover and says whether its data is real or sample. |
| Light and dark, phone and desktop | Follows the reader's light or dark setting and fits a phone screen. |
| Works offline | Each page carries a built-in copy of its styles and behaviour, so it still works without an internet connection. |
| Version badge | A small line at the foot of every page says which release it uses and how it was loaded. |

### When to use it

- Use it when someone has to **understand, navigate and come back to** a lot of material: a system nobody can explain end to end, a review with many findings, a plan with many moving parts.
- Use the decision dashboard only when the reader must **decide something from status**, such as ship or hold.
- Skip it for a short note, an email or a one-page answer. Plain text is faster to write and to read.

### Case study

- **Situation.** A results-processing system had grown over 28 years (1998–2026) into 342 programs and about 127,000 lines of Clipper code (an old database programming language). Nobody could explain it end to end, and it had to be replaced.
- **Task.** Map what the code actually does, so the replacement misses no rule.
- **Action.** The code was run through the skill into one interactive page: the business flow, 18 modules, the data files, the processing pipeline, duplicated programs, risks, and the rules buried in the code. Every statement was marked either as checked against the code or as still a guess.
- **Result.** In about 30–45 minutes there was a navigable map with 14 sections and 14 clickable diagrams. It surfaced a processing pipeline of about 11 stages, 191 near-copies of programs, and the hard-coded rules the new system must keep or fix.

### Quick start

1. Install the skill (see [Install](#install)).
2. Give your assistant the material (code, notes, a spreadsheet, an existing diagram) and ask for the document, for example: *"Use interactive-html-doc to map how this system processes an order, with a flowchart for each stage."*
3. Say who will read it. If it will be shared or published, the assistant keeps the default **pinned** mode; for your own working notes, ask for **living** mode.
4. Open the page. Check the footer badge, then fold, expand and click through it the way a reader would.

### Loading modes

A page made with this skill gets its look and behaviour from two shared files: a stylesheet (the rules for how the page looks) and a script (the code that makes it interactive). The page downloads them from **jsDelivr**, a public content delivery network (a service that hosts files for web pages), and it also carries a built-in copy of both.

| Mode | What it loads | Use it for |
|---|---|---|
| **Pinned** (default) | The exact release the page was made with. The browser checks each file against a fingerprint stored in the page (this is called Subresource Integrity, or SRI) and refuses any file that does not match. | Anything shared, published, sent or kept as a record. |
| **Living** (opt-in) | The latest 1.x release, whatever it is on the day the page is opened. No fingerprint check. | Your own working documents, which should pick up fixes and new features without being rebuilt. |

**What happens offline.** If the shared files cannot be downloaded (no connection, a blocked network, or a file that fails the fingerprint check), the page switches to its built-in copy and keeps working fully. A pinned page's copy is the same release. A living page's copy is the release it was made with, so offline it may be older than what it shows online.

**The footer badge.** The last line of every page reads, for example, `interactive-html-doc 1.5.1 · pinned · online`. It names the release, the mode, and whether the files came from the internet (`online`) or from the page's built-in copy (`offline copy`).

**Why shared documents should be pinned.** A living page changes whenever a new release comes out, so two readers a month apart may see different things, and its files are not checked. A pinned page looks and behaves the same for every reader, every time, and refuses a file that has been tampered with.

---

## review-pane

### What it's for

Reviewing changes to an HTML prototype (a clickable mock-up of a website or app) in place, one change at a time, with a record of every decision.

### Features

| Feature | What the reviewer gets |
|---|---|
| One change at a time | A small floating panel steps through a list of changes, each with what was asked and what changed. Arrow buttons or the `[` and `]` keys move between them. |
| Jump to the change | Each change has a link that scrolls the page to the exact element, highlights it and draws a line to it. The panel moves out of the way so it never covers the change. |
| Approve or reject with a note | ✓ approves a change; ✕ rejects it with a note saying what is still wrong. |
| Save copy | Saves a copy of the page with every decision written into it, ready to send back. |
| Copy feedback | Puts all decisions on the clipboard as plain text, for chat or email. |
| Review rounds | The assistant reads the saved copy, drops approved changes, fixes the rejected ones, adds new requests and starts a fresh round. |
| Light and dark, phone and desktop | The panel can be dragged anywhere and works on a phone. |

### When to use it

- Use it when a prototype changes in **many small steps** and each one needs a yes or no, especially when feedback in chat keeps getting lost.
- Use it when you want a **record** of what was approved and when.
- Skip it for a single change you can discuss in one message, or for documents that are not web pages.

### Case study

- **Situation.** A design system (a shared set of colours, type, components and rules for a product's look) was being decided in an interactive playground page. Each round brought dozens of changes, and feedback kept getting lost in chat.
- **Task.** Review every change in place, and record each decision.
- **Action.** The pane sat on the playground page. Each change had an entry: what was asked, what changed, and a link that jumps to the exact component. Each was approved or rejected with notes, round after round.
- **Result.** The playground went from version 27 to version 120 and beyond in about three days. Every change was reviewed where it lives, and the page was backed by 208 automated checks.

### Quick start

1. Install the skill (see [Install](#install)).
2. Ask your assistant to make or change the prototype and add the pane, for example: *"Apply these changes to the prototype and add a review pane with one entry per change."*
3. Open the page, step through the entries, and mark each ✓ or ✕ with a note.
4. Choose **Save copy** and give the saved page back to the assistant: *"Here is my reviewed copy; run the next round."*

### Loading modes

The pane is a single script that the page downloads from jsDelivr (see the explanation under interactive-html-doc).

| Mode | What it loads | Use it for |
|---|---|---|
| **Living** (the skill's default) | The latest 1.x release. | Review rounds in progress: the pane picks up fixes by itself. |
| **Pinned** | One exact release, which never changes. | A reviewed prototype you send to others or keep as a record. |

**What happens offline.** The pane has no built-in copy. Without a connection the prototype itself still shows and works, but the review panel does not appear.

**No footer badge.** The pane does not add a badge to the page; the assistant can tell you which release a page loads.

**Why shared prototypes should be pinned.** A pinned page keeps the exact pane the review was done with, so the record reads the same later.

---

## Versioning and releases

- Releases are numbered *major.minor.patch* (for example 1.5.0). A **patch** fixes something, a **minor** release adds features without breaking existing pages, and a **major** release (2.0.0) may break them.
- Both skills share one version number, so a release can change one skill and leave the other as it was.
- Each release is tested in a real browser in light mode, dark mode and at phone width before it is published. It is then available on jsDelivr at its exact number and as the latest 1.x.
- Living pages follow every 1.x release automatically, though the network can take a few days to serve a new release everywhere. A 2.x release never arrives by itself.

What changed in each release is listed in the [changelog](https://github.com/pat-madhav/mojo-skills/blob/main/CHANGELOG.md).

## Licence

MIT
