# meet.aibhlinn.ai

A copy of https://aibhlinn.ai with **no price, no offer and no link to a place
of sale or to premium.aibhlinn.ai**. It exists so the Pie Timers widget's
AibhlínnAI QR code can point somewhere the Play app is allowed to link to
(Mal, 9 Dec 2026).

Nothing here is edited by hand. `build.mjs` copies `AibhlinnAI/aibhlinn.ai`
and removes the offer blocks, the Premium advert and buttons, the Premium FAQ
items (page and structured data), Premium footer links and refund pointers.
It then scans the result and fails if `Premium`, `Paddle`, `Foundation`, a
price or a refund link is left. The workflow runs on every push, daily, and
by hand. If it fails, the site stays at its last good version.

Pages keep their `canonical` tags pointing at aibhlinn.ai, so search engines
treat the original as the real one.

To change what is removed, change the rules in `build.mjs`.
