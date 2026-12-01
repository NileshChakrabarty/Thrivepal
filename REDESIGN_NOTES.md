# Thrivepal design note

## Direction

Keep the product calm, warm and direct: a private health check-in, never a sales dashboard or a chat bot. Use the existing cream-and-white surfaces, near-black ink, and small marigold, teal and tomato accents. Display type is Bricolage Grotesque; Plus Jakarta Sans handles UI and body copy. Mukta is reserved for Devanagari so Hindi remains readable. A 4 px spacing rhythm, clear card borders and one strong action per screen make the experience quick to scan on a laptop and still comfortable at 360 px. Motion stays short and purposeful; reduced-motion users get the same information without animation.

## References and what we took

- [Man Matters catalogue](https://manmatters.com/): the source of truth for exact product identity, local pack images, pricing and direct product links—not a layout to copy.
- [NHS service-manual error-message guidance](https://service-manual.nhs.uk/design-system/components/error-message) and [GOV.UK error summaries](https://design-system.service.gov.uk/components/error-summary/): specific, fixable wording beside the field, preserve what the person entered, and make the next action unmistakable.
- [GOV.UK Exit this page](https://design-system.service.gov.uk/components/exit-this-page/): reviewed for privacy-sensitive moments; keep discreet mode separate from the decision to stop a treatment, with no guilt or confirmation barrier.

Use original, non-photorealistic people illustrations; no stock portraits or identifiable customers. Product imagery stays local and links back to its official product page. For photo comparisons, show the same framing and a stated confidence—not a hair count or diagnosis.

## Before → after

- A future treatment-start date could advance despite the date limit → keep the person on the date step, explain the correction beside the labelled field, and disable Next.
- New screens could leave keyboard and assistive-technology users at the old focus point → add skip-to-content and move focus to each screen title; the camera dialog now opens, traps focus, closes on Escape and restores focus to its trigger.
- Unknown URLs lacked a useful recovery path → add a branded 404 with a direct way home.
- Bright status colours relied on white foregrounds → use dark, theme-aware text tokens on green and tomato surfaces for readable contrast.

Existing routes, sample accounts, product data, safety rules, auth, sync, AI providers and APIs remain unchanged.
