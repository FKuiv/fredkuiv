# Portfolio: initial layout concept

Agreed direction, captured on 22 November 2026. This is the design reference for the portfolio's introduction and transition into the work timeline.

## Interactive reference

Open [centered-journey.html](centered-journey.html) directly in a browser. It is self-contained and requires no server or dependencies. Scroll over the scene, drag the “Scroll journey” slider, or use the stage buttons to explore the sequence. Move the cursor over the scene to turn the head.

The slider and stage buttons are preview controls; they are not part of the intended portfolio interface.

## Agreed experience

1. **A single centered sentence.** Start with “Loading the fun.” in the middle of the screen, with a restrained sci-fi game loading atmosphere.
2. **The visitor's globe.** Smoothly replace the sentence with a centered globe. Highlight the visitor's approximate position, with a short location label and a funny remark beside the marker. Example: “Great. Another human with excellent taste.”
3. **Scroll invitation.** Place a screen of repeated “SCROLL TO CONTINUE” text behind the globe, plus a readable foreground scroll cue.
4. **Globe becomes Fred.** Scrolling transforms the same central points and lines into a wireframe face. Keep the object centered throughout this transition. The face follows the visitor's cursor.
5. **Reveal the timeline.** Further scrolling moves the face smoothly to the left and reveals a two-column layout: face on the left, a timeline of Fred's work and projects on the right.

Treat this as one continuous scene, with reversible scroll-driven transitions. Keep the early stages visually sparse; the timeline is where the substantive portfolio text begins.

## Visual direction

- Dark sci-fi atmosphere, fine mint wireframe lines, and restrained lime highlights.
- Centered composition until the work timeline appears.
- Large, quiet typography paired with small system-style annotations.
- Smooth transformation and movement connect the stages.

## Placeholders and implementation decisions

- Fred will provide the actual timeline and portfolio content later. The preview entries are structural placeholders, not biographical claims.
- The head is a generic procedural mesh. The final portrait needs Fred's likeness and a more detailed face model.
- Tallinn is an illustrative location, not a detected visitor position. Browser language and time zone can support personalization; a geographic position requires a location lookup or permission-based geolocation. Choose the final approach during implementation and provide a fallback greeting.
- The globe is a conceptual wireframe sphere. Geographic detail and accurate marker placement remain to be implemented.
- The preview uses a slider and wheel input to demonstrate the sequence. The actual site should map it to normal page scrolling and handle the opening loading transition separately.
- Final timing, a mobile layout for the timeline, touch behavior, and reduced-motion behavior need refinement during implementation.

## Earlier explorations

These preserve the first visual pass for historical context. Their side-by-side text-and-object composition was superseded by the centered journey above.

- [Loading screen](explorations/loading-the-fun.html)
- [Visitor greeting and globe](explorations/hello-stranger.html)
- [Wireframe head and morph control](explorations/meet-the-human.html)

These files are design references and are not wired into the Astro site.
