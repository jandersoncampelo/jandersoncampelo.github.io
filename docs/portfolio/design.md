# Visual identity and wireframes

Status: approved direction (2026-12-07). Engineering Editorial: editorial density, dark default plus selectable light, JC. monogram. No large hero portrait, terminal gimmicks or skill percentage bars.

## Tokens
| Token | Dark | Light |
|---|---|---|
| Background | #161618 | #FAF9F5 |
| Surface | #1E1E22 | #FFFFFF |
| Border | #333338 | #DEDDD7 |
| Primary text | #EBEBEC | #262626 |
| Secondary text | #A1A1AA | #626267 |
| Accent | #FFCB2B | #765800 |

Use dark text on filled yellow buttons, visible keyboard focus, underlined inline links and non-color status labels. Verify contrast to WCAG AA; no color-only meaning.
Headings Schibsted Grotesk; body Source Sans 3; code and metadata IBM Plex Mono. Self-host licensed WOFF2 if available, with system fallbacks and font-display swap. H1 48–56px desktop, responsive clamp; H2 30–36px, H3 22–26px; article 18px/1.7; code 14–15px; metadata 12–14px. Container max 1120px; prose max 720px; spacing multiples of 4px; radius 6–8px. Yellow accents sparingly.

## Wireframes (top to bottom)
- Home: header / concise hero with name, Senior Software Engineer & Technical Leader, value proposition and Explore my work CTA / selected work (one professional and one independent when available) / latest writing / garden invitation / footer. About/contact accessible within two clicks.
- Writing: headline and description / optional simple topic filter if content warrants / article rows with title, summary, date, format, language and read time / footer.
- Article: back to Writing / title and summary / author, dates, language, read time / optional meaningful cover / TOC / readable body / references and related content / footer. TOC optional sticky on wide screens, inline on mobile.
- Projects: headline / responsive two-column cards (single-column mobile) / category, status, tech, summary / details.
- Project detail: overview / role and responsibilities / architecture / decisions and trade-offs / outcomes, lessons and limitations / repository or demo if approved / related writing.
- About: biography / engineering philosophy / professional timeline / education and credentials / contact and optional approved résumé.
- Vault: retain Quartz presentation; clear back link to root.
- 404: clear explanation and links home/writing/vault.

## Components and behavior
Header, footer, theme toggle, project card, article row, topic label, status badge, prose layout, TOC, code block, figure/caption, decision callout, related content, empty state. Native semantic HTML; mobile navigation accessible by keyboard; no JS required for reading/navigating. Persist theme preference locally; initialize before paint, default dark. Respect reduced motion. At 320px avoid page-wide overflow; code/table overflow is local. Test keyboard, focus, contrast and screen reader landmarks. No unnecessary animations or stock decoration.
