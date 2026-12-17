---
title: How spaced repetition works
description: Understand how Acorny schedules recall cards and uses rating buttons to choose review intervals.
---

Spaced repetition is a review method that shows material again after a delay. The delay grows when you remember a card and shrinks when you struggle. Acorny uses this idea to keep highlights from becoming a passive archive.

In Acorny, the review item is a recall card generated from a saved highlight. You try to remember the idea, then rate the result. That rating changes the next review interval.

## The basic loop

1. Save or import a highlight.
2. Acorny makes the highlight eligible for review.
3. Review shows a recall card.
4. You answer from memory.
5. You rate how well you remembered it.
6. Acorny schedules the next review interval.

This loop works best when highlights contain complete ideas. A full sentence is usually easier to review than a short phrase.

## What rating buttons mean

The rating buttons are not a grade. They are feedback for scheduling.

Cards that ask you something (question, AI recall, cloze, and reverse cards) have two buttons: **Forgot** and **Remembered**. A partly right answer counts as Forgot.

Cards that show the whole passage have four: Again, Hard, Good, and Easy. See [Rating buttons](/review-recall/how-review-works/#rating-buttons) for when to use each one.

Use the rating that describes recall before rereading the original highlight. If you reread first, the card will feel easier than it actually was.

## How the next date is chosen

For cards that ask you something, Acorny uses FSRS, an open-source scheduling algorithm. It looks at every rating you have given that card and estimates how fast you are forgetting it. The card returns when you still have about a 90% chance of remembering.

If you remember a new card every time it is due, the waits are roughly 2 days, 11 days, 6 weeks, then 5 months. They never go past 180 days. Forgetting it once shortens the wait to a week or less, and it grows again from there.

Cards that show the whole passage use a simpler rule based on SM-2: each rating stretches or resets the previous interval.

## Why some highlights appear later

Not every saved highlight appears in Review immediately. A highlight can be in your library before it becomes due as a recall card. This is normal.

Acorny may also mix due cards with newer material so your library does not stay invisible. If Review says you are caught up, check the Library to confirm the highlights exist, then return later when cards are due.

## What makes a good review card

Good review cards come from highlights that express a clear claim, principle, definition, or example. These highlights are easier to remember and apply.

Weak review cards often come from:

- Half sentences without context.
- Quotes that depend on a previous paragraph.
- Long excerpts with several ideas at once.
- Lists where each item should be reviewed separately.

When possible, save one idea per highlight.

## How imports affect review

Imported highlights can enter the same review system as extension-saved highlights. A large import may add many new candidates at once, but they do not all need to appear in one session. Acorny schedules review work so the library can become reviewable over time.

If you import thousands of highlights, start by checking the Library and provider guide. Then review in normal sessions instead of trying to process the whole import manually.

## Related pages

- [How review sessions work](/review-recall/how-review-works/)
- [Quick start](/getting-started/quick-start/)
- [Highlights are not showing up](/troubleshooting/highlights-not-showing/)
