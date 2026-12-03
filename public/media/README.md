# KAKU Ethiopia visual media library

This directory is the curated visual asset library for the KAKU Ethiopia website.

## Collections

- `hero/` — national landscape and city establishing visuals
- `tourism/` — destinations and natural heritage
- `culture/` — living culture, crafts, food and traditions
- `history/` — historic sites and properly attributed archival material
- `economy/` — industry, services and economic activity
- `agriculture/` — farms, coffee, livestock and food systems
- `trade/` — ports, logistics, exports and market activity
- `infrastructure/` — transport, energy, water and public works
- `investment/` — verified facilities and investment locations
- `intelligence/` — product visualizations and evidence interfaces
- `maps/` — maps with clear source, date and boundary metadata
- `posters/` — approved campaign and editorial artwork

## Evidence and licensing

Every published asset must have a traceable source, creator, license and attribution record in its folder README or a neighboring `*.license.md` file. Confirm that the depicted subject and Ethiopian location are accurate. Do not present synthetic imagery as documentary photography.

## Video delivery standard

Use optimized MP4 (H.264) with WebM where available. Every video must have a locally hosted poster image, muted autoplay, loop and playsInline behavior when autoplay is appropriate. Lazy-load below-the-fold video, never autoplay sound, and provide a static image fallback. Keep a static experience for reduced-motion preferences and browsers that cannot play the video.

## Current asset status

The existing homepage uses the repository's bundled Addis Ababa image as a cinematic static fallback. No licensed landscape video has been supplied or added yet; the hero does not request a missing video URL. The media subdirectories are ready for approved assets.


## Optional cinematic hero video

The homepage can use an approved, publicly accessible MP4 video through the frontend build variable `VITE_KAKU_HERO_VIDEO_URL`. Leave this variable unset to retain the bundled Addis Ababa image fallback. Do not point it to unlicensed stock or AI-generated footage presented as documentary photography.

Before configuring the variable, add a neighboring license record documenting the videographer, original source URL, license and attribution, date acquired, and verified Ethiopian location/subject. Keep the clip short, compressed, muted, and suitable for looping. The implementation keeps the image beneath the video as a visual fallback and hides motion video when the visitor requests reduced motion.
