# Portfolio: initial layout concept

Agreed direction, captured on 22 November 2026. Factory Pop, its light and dark themes, and the typography below are approved. This is the design reference for the portfolio's introduction, transition into the work timeline, and journal treatment.

## Interactive reference

Open [pop-art-journey.html](pop-art-journey.html) directly in a browser. This is the current reference for the agreed layout, colors, and typography. It requires no server; Google Fonts requires an internet connection. Scroll over the scene, drag the “Scroll journey” slider, or use the stage buttons to explore the sequence. Move the cursor over the scene to turn the head, and use the theme toggle to compare light and dark modes.

The slider and stage buttons are preview controls; they are not part of the intended portfolio interface.

The preview opens at the work timeline so the typography and reading layout are immediately visible. The actual website should start with “Loading the fun.” Timeline and article content remain placeholders. The reference is not yet wired into the Astro homepage.

## Approved palette: Factory Pop

| Brand color | Hex | Role |
| --- | --- | --- |
| Bubblegum pink | `#FF4F9A` | Playful details, timeline markers, artwork, and project covers |
| Lemon yellow | `#FFE347` | Bold color blocks and dark-mode display titles |
| Cobalt blue | `#2146E8` | Light-mode titles, links, wireframes, and saturated artwork in either mode |
| Warm paper | `#FFF8E9` | Light-mode canvas and dark-mode reading text |
| Ink / warm charcoal | `#191719` | Light-mode text and dark-mode canvas |

### Light and dark theme roles

| Role | Light mode | Dark mode |
| --- | --- | --- |
| Page and journal background | `#FFF8E9` | `#191719` |
| Main text | `#191719` | `#FFF8E9` |
| Secondary text | `#60545D` | `#BFB4BA` |
| Display emphasis and face features | `#2146E8` | `#FFE347` |
| Links and wireframe lines | `#2146E8` | `#99ACFF` |
| Markers and playful accents | `#FF4F9A` | `#FF4F9A` |
| Structural dividers | `#BFB2A5` | `#514951` |

Keep pink, yellow, and cobalt saturated in artwork in both modes. Use ink text on pink and yellow blocks, and warm paper text on cobalt blocks. In dark mode, use the lighter blue for small links and fine wireframe lines. Large reading areas use the neutral canvas and main text colors; keep bright accents out of paragraph text. Underline text links.

Use repetition, flat color blocks, ink outlines, and occasional halftone texture to carry the pop-art character. Keep the opening sparse and let the work and journal sections carry more of the print-inspired detail. Avoid glow effects as the primary visual language.

## Approved typography

| Font | Role | Guidance |
| --- | --- | --- |
| [Medula One](https://fonts.google.com/specimen/Medula+One) | Opening sentence, display titles, identity reveal, and large section titles | Regular 400; use generously sized, short phrases |
| [Sofia Sans Condensed](https://fonts.google.com/specimen/Sofia+Sans+Condensed) | Navigation, timeline and article headings, dates, tags, and small labels | Regular 400 for metadata, semibold 600 or bold 700 for headings |
| [Sofia Sans](https://fonts.google.com/specimen/Sofia+Sans) | Paragraphs, descriptions, and blog articles | Regular 400; semibold 600 for emphasis and links |

For full blog articles, target 18–20px body text, line-height around 1.6, and a reading width of roughly 55–70 characters. Keep Medula One out of body text and avoid condensed type for long paragraphs. Font roles remain the same in both themes. Load fonts with `display=swap` and provide sans-serif fallbacks.

## Agreed experience

1. **A single centered sentence.** Start with “Loading the fun.” in Medula One in the middle of the screen, with a sparse loading atmosphere and a playful Factory Pop accent.
2. **The visitor's globe.** Smoothly replace the sentence with a centered globe. Highlight the visitor's approximate position, with a short location label and a funny remark beside the marker. Example: “Great. Another human with excellent taste.”
3. **Scroll invitation.** Place a screen of repeated “SCROLL TO CONTINUE” text behind the globe, plus a readable foreground scroll cue.
4. **Globe becomes Fred.** Scrolling transforms the same central points and lines into a wireframe face. Keep the object centered throughout this transition. The face follows the visitor's cursor.
5. **Reveal the timeline.** Further scrolling moves the face smoothly to the left and reveals a two-column layout: face on the left, a timeline of Fred's work and projects on the right.
6. **Continue into the journal.** Follow the work section with blog content using a quiet reading surface, Sofia Sans paragraphs, condensed article headings, and colorful artwork. On narrow screens, stack the face above the timeline and article artwork above its text.

Treat this as one continuous scene, with reversible scroll-driven transitions. Keep the early stages visually sparse; the timeline is where the substantive portfolio text begins.

## Visual direction

- Factory Pop in both light and dark modes, using the approved role mappings above. This replaces the earlier mint-and-lime sci-fi palette.
- Centered composition until the work timeline appears.
- Expressive Medula One display type paired with Sofia Sans Condensed labels and readable Sofia Sans paragraphs.
- Smooth transformation and movement connect the stages.

## Placeholders and implementation decisions

- Fred will provide the actual timeline and portfolio content later. The preview entries are structural placeholders, not biographical claims.
- The head is a generic procedural mesh. The final portrait needs Fred's likeness and a more detailed face model.
- Tallinn is an illustrative location, not a detected visitor position. Browser language and time zone can support personalization; a geographic position requires a location lookup or permission-based geolocation. Choose the final approach during implementation and provide a fallback greeting.
- The globe is a conceptual wireframe sphere. Geographic detail and accurate marker placement remain to be implemented.
- The preview uses a slider and wheel input to demonstrate the sequence. The actual site should map it to normal page scrolling and handle the opening loading transition separately.
- Final timing, touch behavior, and reduced-motion behavior need refinement during implementation. The reference demonstrates a stacked mobile layout, but the final site still needs responsive and accessibility verification.

## Earlier explorations

These preserve earlier passes for historical context. Use the current pop-art reference and approved tokens above for new work.

- [Original centered journey](centered-journey.html) — preserves the agreed scene sequence before Factory Pop styling; its mint-and-lime colors and Arial typography are superseded.
- [Loading screen](explorations/loading-the-fun.html)
- [Visitor greeting and globe](explorations/hello-stranger.html)
- [Wireframe head and morph control](explorations/meet-the-human.html)

These files are design references and are not wired into the Astro site.
