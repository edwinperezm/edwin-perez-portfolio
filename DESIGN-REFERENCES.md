# Portfolio composition references

These are individual templates or entries inspected for the current homepage.
Their branding, assets, fictional content, and source code were not imported.

| Reference                                                            | Observed pattern                                                                 | Adaptation                                                                                                                   |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| MotionSites, Paper Craft, editorial page (§8 of the harvested brief) | A large colored cover with a smaller editorial sheet overlapping its edge        | Blue typographic profile with the experience sheet overlapping it; layered entry tied to scroll                              |
| MotionSites, Sea Ring, opening sequence (§8)                         | Masked wordmark letters, percentage, a deliberate reveal, and an accessible skip | Legible intro that completes before the SVG lockup starts; skip on keyboard, repeat visits, anchor links, and reduced motion |
| MotionSites, Shelf Hero / Vasari VHS Hero                            | A continuous shelf of projects with imagery as the primary navigation            | Square, touching carousel images; internal image movement while card geometry and titles stay stable                         |
| [Unikorns on CTA.gallery](https://www.cta.gallery/cta/unikorns.work) | A contained, light form set apart from the surrounding scene                     | A three-field letter on a blue contact surface; a single action opens an email draft                                         |
| [Trove on Footer.design](https://www.footer.design/sites/trove)      | A light closing composition, compact navigation, and a large horizontal wordmark | Light contact-to-footer transition and a horizontal Edwin Pérez signature                                                    |

The three practice sheets are an original composition that connects the existing
Product, Systems, and Delivery disciplines to actual portfolio projects. They
stack on taller desktop screens and become normal readable blocks on mobile,
short screens, or reduced motion.

Also inspected: Chaosmos on Footer.design, Podium Automation’s values section on
Unsection, Chroma via BentoGrids, and Navbar Gallery’s current entries. These were
context, not claims of importing their components. The work index stays a reel.

## Content and QA

- Career claims, project roles, and the Promo Express result come from
  `src/lib/portfolio.ts`. No new business results or product screenshots were
  invented. Project covers remain the existing illustrative images.
- The form opens a local email draft; its confirmation never claims delivery.
- `node scripts/portfolio-qa.mjs <base-url> <screenshot-prefix>` checks the intro,
  square/flush geometry, first/middle/last carousel states, keyboard access, Back
  restoration, responsive overflow, form validation, draft creation, mobile
  navigation, reduced motion, redirects, and all six case routes in Chrome.
- Screenshots and verdicts are written to the ignored `screenshots/` directory.
  The original sandbox smoke runner requires `/workspace`; this runner also
  supports the repository’s macOS workspace.
