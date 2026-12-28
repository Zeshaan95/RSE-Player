# al-Ājurrūmiyyah study companion

A web app for learning, memorising and applying the whole of al-Ājurrūmiyyah (الآجرومية) through
active recall, spaced repetition and iʿrāb.

## Run it

```bash
npm install
npm run dev     # development server
npm test        # all tests
npm run build   # type check and production build
```

To deploy on Vercel, import the repository and set **Root Directory** to `arabic-grammar-app`.
`vercel.json` sends every address to the app, so refreshing any page works.

## The text

`content/source/ajrumiyyah-matn.txt` holds the matn from the Dār al-Ṣumayʿī edition (1419/1998), taken
from al-Maktaba al-Shāmila through the OpenITI corpus. Its header lists the few corrections made to the
digital copy. `src/lib/content.test.ts` compares every word of the app with that file, so an accidental
change to the matn fails the tests.

The source has no vowel marks. The vowel marks, translations, explanations, examples and exercises were
written for this app and should be checked by a teacher.

## Content files

Each file in `content/chapters` is one chapter and is loaded automatically. The format is described in
`src/types/content.ts`. When editing, keep existing ids: saved progress refers to them. In each lesson
the `memorisationSections` joined together must equal `matnArabic`.

`content/teaching` holds the guided teaching of each lesson: a puzzle, short steps that each end in a
question, a worked example, and what the student should be able to say at the end. Every option of a
question has its own feedback. `[[Double brackets]]` mark the words to notice. `LessonTeacher.tsx` adds the
matn, line by line, after the last step.

A lesson's `goingDeeper` notes hold teaching that goes beyond the matn. They are shown under their own
heading, so they are never confused with the text or its explanation.

`content/verbs` holds the verb section (ṣarf), which is not part of the matn: `topics.json` has the short
lessons, and `verbs.json` lists regular three-letter verbs by root and vowel pattern. The tables are not
stored. `src/lib/verbs.ts` builds every form, so adding a verb takes one line.

## How the code is organised

- `src/lib/srs.ts`: review intervals, mastery, and how much help an item gets
- `src/lib/cards.ts`: turns any study item into a question, and limits how a wrong answer can be rated
- `src/lib/reviewQueue.ts`: chooses today's review
- `src/lib/irabPractice.ts`: iʿrāb levels and questions
- `src/lib/verbs.ts`, `verbCards.ts`: conjugation, and the verb questions made from it
- `src/components/StudyCard.tsx`, `StudyRunner.tsx`: the one question interface used by every mode
- `src/store`: saved state. `src/lib/storage.ts` is the only file that touches browser storage, and the
  place to connect a backend
