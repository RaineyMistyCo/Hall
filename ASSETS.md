# Hall assets and attribution

Template: Ethereal by HTML5 UP (AJ), https://html5up.net/ethereal
Original template license: Creative Commons Attribution 3.0, retained in LICENSE.txt.
Adaptations: Hall content, site and section navigation, accessible controls, responsive overrides and new generated imagery. The original Google Fonts import is removed; fonts and scripts are served locally. No build step is needed.

## Generated photographs

Created with the built-in image_gen tool. These are imagined decorative scenes, not photographs of Tingxu Chen, an actual campus, the creator's property or completed projects.

### images/mist-garden.jpg

Final generation prompt:

Use case: photorealistic-natural. Asset type: photographic hero for a personal website adapting HTML5 UP Ethereal. Generate a vertical 2:3 fine-art landscape photograph of a quiet misty garden path leading toward a weathered stone arch, distant mountain lake visible beyond the arch, lush ferns and wet grasses in foreground. Blue-hour mist with subtle peach sunrise light, desaturated plum shadows, pale lavender atmosphere and sage greenery. Tangible natural stone and leaf textures, editorial analog film photography, restrained fine grain, realistic not fantasy illustration. Composition designed for a tall narrow website image panel; a winding path and arch in center, layered depth and softly open top. No people, no buildings resembling an identifiable university, no lettering, no logos, no watermark. This is decorative imagined imagery, not a photo of a real person's property.

### images/creative-study.jpg

Final generation prompt:

Use case: photorealistic-natural. Asset type: wide background photograph for a personal portfolio website using HTML5 UP Ethereal. Generate a cinematic editorial interior photograph of an unoccupied creative study by a tall window overlooking a rain-drenched garden and distant mountains in mist. A modest wooden desk with an open blank notebook, a few books, a small generic robotics arm model, and an unlit computer display. Calm meeting of engineering and literary creation. Soft natural lavender-blue window light and warm amber lamplight, muted rose and deep charcoal, realistic objects and textures, fine film grain. Wide 3:2 composition; the interesting desk objects and window concentrated on the left half; the right half darker and uncluttered to support overlaid white text. No people, no readable text, no logos, no watermark, no futuristic holograms. Imagined illustrative setting, not a claim about someone's actual workspace.


images/bg.jpg and images/overlay.png are the original template's background texture assets. Third-party script and icon notices remain in their original files. The contact form is disabled until an actual delivery method is supplied.


## Architecture refactor

The retained Ethereal visual stylesheet now lives at assets/css/vendor/ethereal.css and is loaded in a lower-priority CSS layer. Hall owns layout and panel styles in separate files. Legacy jQuery, browser/breakpoint helpers and template main.js were removed from the runtime and repository; native deferred modules own scrolling and navigation. No generated photographs were changed. See ARCHITECTURE.md.
