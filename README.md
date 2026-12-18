# System Compare

A web app that helps people choose a computer by what they'll use it for and what they can spend. It rates each computer for that use, explains why in plain words, and compares up to four side by side. It covers everyday use, gaming, creative work, business, and running AI models on your own computer.

Built by [Daniel Seog](https://danieljseog.vercel.app), with the help of [Claude Code](https://claude.com/claude-code).

> **Demo data.** This is set up as a pretend store. Specs and prices come from each maker's own website, read on December 17, 2026, and every product links to its maker's page. **Stock numbers are made up.** Prices change, so check the maker's page before buying.

| Finding a computer | Comparing side by side |
|---|---|
| ![The AI desktops page, with filters on the left and rated computers on the right](docs/list.png) | ![A comparison of three laptops with a recommendation](docs/compare.png) |

## Contents

- [Run it](#run-it)
- [What it does](#what-it-does)
- [How it's built](#how-its-built)
- [Products and sources](#products-and-sources)
- [Design decisions](#design-decisions)
- [Accessibility](#accessibility)
- [How the ratings work](#how-the-ratings-work)
- [Research and sources](#research-and-sources)
- [Limits](#limits)

## Run it

You need [Node.js](https://nodejs.org). Nothing else to install.

```bash
node server.js
```

Then open http://localhost:4173. Double-clicking `index.html` also works.

## What it does

- **Rates every computer for what you need:** home, school, business, software development, photo and video, CAD and 3D, gaming, AI and robotics. Ratings show what's above or below the recommendation, not just a score.
- **AI estimates:** pick a model, how you'll use it, how many people and how much text, and it works out whether the model fits in fast memory and roughly how many words a second it writes.
- **Filters that count correctly:** every number beside a filter matches what you get when you choose it.
- **Side-by-side comparison of up to four,** with a recommendation, "Choose it if" reasons for each, and a cheaper option when one does the same job.
- **Live stock, ready to connect:** each refresh asks the server for stock, and the server checks its source first. It can read a store's feed or a spreadsheet. If the source fails, it keeps the last good numbers. See [The stock server](#the-stock-server).
- **Works everywhere:** from 320-pixel phones to large monitors, by keyboard, and zoomed to 400%.

## How it's built

Plain HTML, CSS and JavaScript in the browser, and a small Node.js server with no packages.

| File | What it does |
|---|---|
| `index.html`, `styles.css`, `app.js` | The pages people see |
| `engine.js` | Ratings, AI speed estimates, recommendations and "Choose it if" reasons |
| `filters.js` | The filters, their order and counts |
| `data.js`, `chips.js` | Uses, AI models, processors and graphics figures |
| `source/` | The product list, one line per computer, with a link to the maker's page |
| `build-catalog.js` | Turns `source/` into `catalog.js` (`node build-catalog.js`) |
| `stock.csv`, `stock.js` | Sample prices and stock, and the version the page loads |
| `server.js`, `update-stock.js` | Runs the app and keeps stock current, with the rules for accepting new stock |
| `test.js`, `test-server.js` | Automated checks (`node test.js`, `node test-server.js`) |

### Tests

`node test.js` checks the ratings and filters. Every filter count is compared with what choosing it shows, more than 23,000 counts in all. It also checks the "Choose it if" reasons for every pair of products and 24,000 random groups of three and four, so no reason is untrue or repeated.

`node test-server.js` runs the server against a pretend stock feed with ten kinds of failure, 100 refreshes at once, and attempts to open private files.

### The stock server

| Source | How to turn it on | What a refresh does |
|---|---|---|
| A store's stock feed | Set `STOCK_FEED_URL`, and `STOCK_FEED_KEY` if it needs one | Gets the newest numbers, at most once a minute however many people refresh |
| `stock.csv` (used now) | Nothing to set | Picks up the file if it has been saved since the last refresh |

Both use the columns `sku, price, was, stock, open_box, open_box_from`. Only `sku` and `stock` are required. When real stock is connected, set `sample: false` in `STORE` in `data.js`.

When something goes wrong, the page keeps the last good numbers and their real time. A refresh waits 4 seconds at most. Only the app's own pages can be opened from outside, and a feed key is never sent to visitors or written to the log.

## Products and sources

34 computers from Apple, Lenovo, HP, Framework and NVIDIA. Each one's specs and price were read from the maker's own page on December 17, 2026. Each product links back to its page.

| Maker | Pages read |
|---|---|
| Apple | Tech specs for [Mac mini](https://www.apple.com/mac-mini/specs/), [iMac](https://www.apple.com/imac/specs/), [Mac Studio](https://www.apple.com/mac-studio/specs/), [MacBook Neo](https://www.apple.com/macbook-neo/specs/), [MacBook Air](https://www.apple.com/macbook-air/specs/) and [MacBook Pro](https://www.apple.com/macbook-pro/specs/), plus Apple Store pages for starting prices |
| Lenovo | Store listings for [laptops](https://www.lenovo.com/us/en/laptops/), [gaming laptops](https://www.lenovo.com/us/en/d/gaming-laptops/) and [desktops](https://www.lenovo.com/us/en/desktops/) |
| HP | Store listing for [laptops](https://www.hp.com/us-en/shop/vwa/laptops) |
| Framework | [Framework Desktop](https://frame.work/desktop) |
| NVIDIA | [Jetson Orin Nano Super Developer Kit](https://www.nvidia.com/en-us/autonomous-machines/embedded-systems/jetson-orin/nano-super-developer-kit/) |

**How the list was chosen:** a spread of prices and uses from each maker. Products were left out if the page didn't name the exact processor or graphics, because the ratings depend on them. Specs a page didn't give show as "Not listed". No product photos are used, because they belong to their makers.

**From general knowledge, not a page read for this project:** processor core and thread counts for the Ryzen 5 220, Ryzen 7 250, Ryzen 5 5625U, Core i5-13450HX, Core i7-14650HX and Core i7-13620H, and the Jetson kit's $249 price from NVIDIA's announcement. Check these before quoting them.

## Design decisions

The rule for every page: **the same thing is always in the same place, looks the same and works the same.**

### What was inconsistent, and the fix

| Problem | Fix |
|---|---|
| Search moved around: beside the budget on most pages, on a second row on AI pages, half width on phones, and missing from comparisons | One search box in the header on every page, including comparisons. Same place, same size. |
| Search only looked in the page you were on, and stopped there | If nothing matches, it links to the pages that do have a match, such as "Apple Desktops (9)" |
| The menu had three styles: plain links, an outlined AI button, and a strip of tabs that pushed some pages down | One menu with one style. The Apple and AI choices (desktops, laptops, robotics) sit beside the page title, so nothing else moves. |
| Nothing in the menu was marked on the comparison page | The current section is always marked |
| The questions at the top changed order and width from page to page | One grid. What you need it for is always first, and budget is always second. |
| Two products used one comparison layout, and three or four used another | One layout for two, three or four |
| "Choose this one if…" cards and the AI speed table had their own columns that didn't line up with the products | Both are now rows in the same table, under the product they describe |
| Comparison rows appeared and disappeared, or showed a dash | The same rows in the same order every time, with words instead of dashes. "More details" and the AI rows show only when there is something to put in them. |
| Gray text blended together, and nothing stood out | Darker gray, bold answers, and light color behind ratings (see below) |

### Page layout, top to bottom

1. **Header:** name, store and search.
2. **Menu:** Desktops, Laptops, Apple, AI computers, Help.
3. **Your needs:** what it's for and your budget. AI adds one more question, the model.
4. **Page:** filters on the left, products on the right. Comparisons use the full width.

On phones the order is the same. Filters open in their own panel, and "AI computers" shortens to "AI" so the whole menu fits.

### Keeping the AI page simple

The AI page had eight menus and up to four lines of text above the first computer, and showed the page name twice. What changed:

- **Three questions at the top:** what AI should do, budget and model. These are the ones people can answer.
- **Five settings moved to the filter panel,** under "AI settings": people using it, how it's used, chat length, answer quality and software. They start on common choices, and "I want AI to" adjusts how it's used and the chat length. Nothing was removed.
- **Two short paragraphs** instead of three or four lines. Speed is given in words a second, not tokens.
- **The title names the section** ("AI computers" or "Apple"), and the buttons beside it say which kind, so nothing is repeated.
- **Comparisons list the AI settings in use,** because the filter panel isn't shown there.

### Spacing

Related things sit close together, and separate things have clear space between them. Every page uses the same values: about 6 to 12 pixels inside a group, 14 to 24 between groups, and 36 between the filters and the products (28 on smaller windows). This follows the grouping advice in the visual hierarchy article under [Research and sources](#research-and-sources).

### The comparison table

- One label column, then equal columns for each product.
- Rows are grouped: How well it fits, Main specs, Connections and what's included, Stock and buying. The answer comes first and buying comes last.
- Product names and prices stay on screen while you scroll. On small windows where three or four products don't fit, the table scrolls sideways instead.
- The recommended product has a green label and a light green column. The label says "Recommended", so it doesn't depend on color.

### Color

Each color has one job. The palette is my own: a dark slate header and a deep blue for actions.

| Color | Used for | Contrast with its background |
|---|---|---|
| Slate `#102028` | Header and menu | 16.7 to 1 |
| Blue `#0b6e99` | Main buttons, and the line under the current menu item | 5.7 to 1 |
| Dark blue `#085a7d` | Links | 7.6 to 1 |
| Navy `#1d3850` on `#e9eff5` | Section headings in the comparison, and the chosen Apple or AI page | 10.5 to 1 |
| Green | Excellent, Good, in stock, recommended | 4.6 to 1 or more |
| Amber | Ratings in the middle | 5.8 to 1 or more |
| Red | Poor ratings, old prices, over budget | 5.4 to 1 or more |
| Gray `#4b4f53` | Labels and notes | 8.3 to 1 |

### Text

- **Font:** Open Sans, with Arial as the backup.
- **Sizes:** 24 pixels for page titles, 20 for prices, 18 for section headings, 17 for product names in the list, and 14 to 16 for the rest.
- **Bold is only for what people look for:** product name, SKU, price, stock, rating and the spec values. Labels stay regular, so the answer stands out from the question.
- **Color behind text** is used for ratings, the recommended product, selected items, section headings and the cheaper suggestion. Too much of it and nothing stands out.

### Buttons

- **Blue** is the main action, such as View at Lenovo or Compare.
- **White with an outline** is everything else, such as Filters, Copy link and Print. They were solid navy, which competed with the blue ones.
- **Underlined text** is for small actions, such as Remove and Clear all.

## Accessibility

The goal is that anyone can use this, including people with low vision, people who use a keyboard or screen reader, and people who don't know computers well. I used the Web Content Accessibility Guidelines (WCAG) 2.2, the main international standard, and well-known usability rules.

| Practice | What the tool does | Source |
|---|---|---|
| Text must stand out from its background, at least 4.5 to 1 | All text on the pages checked passes | [W3C: contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |
| Don't rely on color alone | Ratings, stock and "Refurbished" are always words as well as colors | [W3C: design tips](https://www.w3.org/WAI/tips/designing/) |
| Make controls easy to spot and use labels | Product names are blue links, buttons look like buttons, every field has a visible label | [W3C: design tips](https://www.w3.org/WAI/tips/designing/) |
| Make targets at least 24 by 24 pixels | Buttons, boxes and menus meet it. Links inside sentences are exempt | [W3C: target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) |
| Keep the focused item visible | Bars that stay on screen never cover what a keyboard user has selected | [W3C: focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) |
| Work zoomed in to 400% without sideways scrolling | Fits a 320-pixel-wide screen | [W3C: reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) |
| Fit any window size | The layout adapts to the space it has. Text and buttons don't overlap, get cut off or move out of place | [W3C: design tips](https://www.w3.org/WAI/tips/designing/) |
| Size fields for what goes in them | The search box is long, and the menus share one width that fits most choices instead of stretching across the page | [GOV.UK: text input](https://design-system.service.gov.uk/components/text-input/) |
| Keep controls the same size on a page | Menus, boxes and buttons are 38 pixels tall with a mouse and 44 for touch | [Carbon: dropdown](https://carbondesignsystem.com/components/dropdown/usage/) |
| Make touch targets bigger on phones and tablets | Buttons, menus and filters are at least 44 pixels tall on small windows and touch screens | [Baymard: filter design](https://baymard.com/learn/ecommerce-filter-ui) |
| On phones, put filters in their own full-screen panel, with a button that stays in view and shows how many results to expect | Filters, sort and page size stay at the top while scrolling. The panel ends with "Show 25 products" | Same |
| Use headings to group content | Each product name is a heading, so screen-reader users can jump between products | [W3C: design tips](https://www.w3.org/WAI/tips/designing/) |
| Show what is going on | Product count, chosen filters and the stock button always show the current state | [Nielsen Norman Group: 10 usability rules](https://www.nngroup.com/articles/ten-usability-heuristics/) |
| Speak the user's language | Plain labels, with short hints where a term may be new | Same |
| Make it easy to undo and go back | Clear one choice, one group or everything. The comparison page has a Back button that returns to the same place in the list, with the same filters | Same |
| Keep repeated things in the same place | Search, menu and questions are in the same order on every page | [W3C: consistent navigation](https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html) |
| Offer help where people need it | Help in the menu, with four steps, and "How ratings work" beside the results | Same |
| An on/off switch should act right away | The stock button updates the list at once | [Nielsen Norman Group: toggle switches](https://www.nngroup.com/articles/toggle-switch-guidelines/) |

All of these pages were read directly. Text follows the size set in the browser.

**How it was checked:** during development, a script measured contrast, target size and labels, and moved keyboard focus through every control. For this version, every page and two comparisons were checked at six window widths from 320 to 1,920 pixels for sideways scrolling and cut-off text. It hasn't been tried on physical phones, with a screen reader, a standard accessibility testing tool, or by people with disabilities. So it is built to WCAG 2.2 practices, but it isn't certified as meeting them.

## How the ratings work

- **Everyday uses:** each computer's processor, memory, storage and graphics are compared with a minimum and a recommended level. Business also looks for Windows 11 Pro or macOS.
- **AI:** the tool works out whether the model fits in fast memory, then estimates how quickly it will answer.

### "Choose it if"

The comparison page gives one clear recommendation. In the table, the "Choose it if" row gives each computer a short list of reasons someone might pick it: price, availability, carrying it, a built-in screen, Mac or Windows, graphics, memory, storage, screen type, upgrades, or new versus refurbished. The rules:

- Only facts from the product data. If a detail isn't listed, it isn't used.
- Only differences big enough to notice, such as 1.5 times the memory.
- At most four reasons each, most useful first.
- If only one computer can do the job, it says so and skips the lists. If none can, the row is hidden.
- If there's no clear advantage, it says that too.
- With three or four products, one has to stand out from all the others to get a reason.

The size limits are my own judgment. Battery life and weight aren't in the product data, so the page reminds people to check them for laptops.

## Research and sources

"Read" means I read the page itself. "Search summary" means only a search engine's summary was read, so open the link and confirm before quoting it.

### Design and usability

| Source | How | What I took from it |
|---|---|---|
| [W3C: consistent navigation](https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html) | Read | Anything repeated across pages should stay in the same order. It helps people who remember where things are, zoom in, or use a screen reader. A search box in a fixed place is one of its examples. |
| [Nielsen Norman Group: comparison tables](https://www.nngroup.com/articles/comparison-tables/) | Read | Products as columns, features as rows, labels on the left. Missing or uneven information is the biggest problem. Light column shading can help. Compare five at most, and let people remove items. |
| [Nielsen Norman Group: visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) | Read | Use color, weight and size to show what matters, but sparingly. If everything stands out, nothing does. Use space to show what belongs together. |
| [Nielsen Norman Group: 10 usability rules](https://www.nngroup.com/articles/ten-usability-heuristics/) | Read | Be consistent, and keep the design minimal. |

### Where people look, and clear labels

| Source | How | What I took from it |
|---|---|---|
| [Nielsen Norman Group: attention leans left](https://www.nngroup.com/articles/horizontal-attention-leans-left/) | Read | People spend 80% of their viewing time on the left half of the page (2017 study, 120+ people). |
| [Nielsen Norman Group: scrolling and attention](https://www.nngroup.com/articles/scrolling-and-attention/) | Read | 57% of viewing time is spent before scrolling, and 74% in the first two screens (2018). |
| [Nielsen Norman Group: "Learn more" links](https://www.nngroup.com/articles/learn-more-links/) | Read | Vague labels make people hesitate. Say what they will get. |
| [GOV.UK: details component](https://design-system.service.gov.uk/components/details/) | Read | Hide only what some people need, with a short, descriptive label. |

These are published studies of other websites. Nobody has measured clicks on this tool yet.

### Page numbers

| Source | How | What I took from it |
|---|---|---|
| [U.S. Web Design System: pagination](https://designsystem.digital.gov/components/pagination/) | Read | One line of page numbers, always show the first and last page, mark gaps with "…", let people choose how many to show. |
| [PatternFly: pagination](https://www.patternfly.org/components/pagination/design-guidelines/) | Read | Page controls above and below the list, with a per-page menu. |
| [Baymard: product listing pages](https://baymard.com/blog/product-listing-page-plp-ux) | Read | Use a list for products chosen by specs, and keep filters visible on desktop. It prefers "Load more" to endless scrolling; I chose page numbers instead. |
| [VA design system: pagination](https://design.va.gov/components/pagination) | Search summary | Keep the row the same length on every page. |
| [Carbon: data table](https://carbondesignsystem.com/components/data-table/style) | Search summary | Compact rows are a standard option for long lists. |

### Filters

| Source | How | What I took from it |
|---|---|---|
| [Nielsen Norman Group: helpful filters](https://www.nngroup.com/articles/filter-categories-values/) | Read | Filters should be appropriate, predictable, free of jargon and in order of importance. |
| [Baymard: filter design](https://baymard.com/learn/ecommerce-filter-ui) | Read | Let people pick several options, show a count beside each, keep filters visible on desktop, offer "clear" for each group and for everything, and have filters for specs like memory. |

**Where I chose differently:** Baymard warns that 20 or more filter groups can overwhelm people and suggests collapsing the less important ones. The laptop pages have about 20. I kept them all open, because opening each one takes extra clicks, and put the most useful at the top. This is worth testing with real users.

### Gaming

| Source | How | What it says |
|---|---|---|
| [Epic Games: Fortnite requirements](https://www.epicgames.com/help/en-US/c-202300000001636/a202300000012731) | Search summary | Minimum 8 GB of memory and built-in graphics. Copies of this page disagree on the recommended memory (8 or 16 GB). |
| [Meta: PC requirements for VR](https://www.meta.com/help/quest/140991407990979/) | Search summary | Recommended: 16 GB of memory and RTX 20 series or Radeon RX 6000 series graphics. Intel Arc is not supported. |
| [Windows Central: Flight Simulator 2024](https://www.windowscentral.com/gaming/xbox/microsoft-flight-simulator-2024-windows-pc-requirements) | Search summary | 16 GB of memory minimum, 32 GB recommended. |
| [Tom's Hardware: Flight Simulator 2024](https://www.tomshardware.com/video-games/pc-gaming/microsoft-flight-simulator-2024-needs-64gb-of-ram-for-ideal-performance-oddly-the-game-install-size-is-only-30gb) | Search summary | 64 GB of memory for "ideal" settings. |

### What people use AI for

| Source | How | What it says | What I did |
|---|---|---|---|
| [OpenAI: How people use ChatGPT](https://openai.com/index/how-people-are-using-chatgpt/) | Read | Three quarters of chats are practical guidance, looking things up and writing. About 70% is not for work. | Put "Answer questions and teach me" and "Write, edit and translate" first |
| [Stack Overflow 2026 survey: AI](https://survey.stackoverflow.co/2026/ai) | Read | Coding assistants are the top use among developers (66%). 69% use AI to write code in areas they know. | "Write code", set to the faster pace |
| [OpenRouter: State of AI](https://openrouter.ai/state-of-ai) | Read | By November 2026, agents used 79% of its AI traffic (tokens) and sent far longer requests than people. | "Do tasks for me", with more speed and longer files |
| [Stack Overflow blog: interview with Ollama](https://stackoverflow.blog/2026/12/10/no-dumb-questions-local-ai/) | Read | Reasons to run AI yourself: privacy, personal assistants, email and private documents. | "Work with long or private files" |
| [Ollama library](https://ollama.com/library?sort=popular) | Read | Most downloaded chat models: Llama 3.1, DeepSeek R1, Llama 3.2, then Qwen and Gemma. | Added Llama 3.2, DeepSeek R1, Qwen3 and Gemma 3 |
| [Hugging Face: most downloaded picture models](https://huggingface.co/models?pipeline_tag=text-to-image&sort=downloads) | Read | Qwen-Image 2.1, Stable Diffusion XL and FLUX.2 are near the top. | Added picture models |

Two limits: the ChatGPT and OpenRouter figures describe online AI, not computers running AI themselves, and I found no good survey of why people run AI at home. The order of the choices is my judgment.

### Picture, video and speech models

| Model | How | Maker's memory figure |
|---|---|---|
| [Stable Diffusion XL](https://stability.ai/news/stable-diffusion-sdxl-1-announcement) | Read | 8 GB |
| [FLUX.2](https://github.com/black-forest-labs/flux2), [klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) | Read | klein: about 8 GB on one page, about 13 GB on the other. dev: compressed version shown on a 24 GB card |
| [Z-Image Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo) | Read | 16 GB |
| [Qwen-Image 2.1 files](https://huggingface.co/unsloth/Qwen-Image-2.1-GGUF) | Read | No maker figure. Worked out from file sizes |
| [Wan 2.2](https://github.com/Wan-Video/Wan2.2) | Read | 5B: 24 GB. 14B: 80 GB |
| [Whisper](https://github.com/openai/whisper) | Read | Turbo: about 6 GB. Large: about 10 GB |
| [Inkling 2 Mini](https://huggingface.co/thinkingmachines/Inkling-2-Mini) | Read | 26.2B, counted as 5.4B active for speed |

Minimum figures below the maker's number are rules of thumb for compressed versions. The processor, memory and storage figures for these models are rules of thumb too. Sizes for the added chat models are from their files on Hugging Face.

### Robotics

| Source | How | What it says |
|---|---|---|
| [NVIDIA: Isaac Sim requirements](https://docs.isaacsim.omniverse.nvidia.com/latest/installation/requirements.html) | Read | Minimum: RTX 4080 with 16 GB, 32 GB of memory, 4 cores. Good: RTX 5080, 64 GB, 8 cores. Ideal: RTX PRO 6000 with 48 GB. Windows 11 or Ubuntu. Among Arm computers, only the DGX Spark is supported. |
| [NVIDIA: GR00T hardware guide](https://github.com/NVIDIA/Isaac-GR00T/blob/main/getting_started/hardware_recommendation.md) | Read | Running it: 16 GB or more of graphics memory, 10+ updates a second recommended. With NVIDIA's speed-up software: AGX Thor 12.4, DGX Spark 10.1, Orin 6.6. Training it: 40 GB or more. |
| [Hugging Face: LeRobot hardware guide](https://huggingface.co/docs/lerobot/main/hardware_guide) | Read | Graphics memory for training: simple skills 2 to 6 GB, SmolVLA 10 to 16 GB, large models 24 to 40 GB. Training on a Mac works but takes hours longer. |
| [NVIDIA: Jetson Thor](https://www.nvidia.com/en-us/autonomous-machines/embedded-systems/jetson-thor/) | Read | 128 GB of memory, 273 GB/s, 14-core processor, 2,070 TFLOPS. |
| [NVIDIA: Jetson AGX Orin technical brief (PDF)](https://nvidia.com/content/dam/en-zz/Solutions/gtcf21/jetson-orin/nvidia-jetson-agx-orin-technical-brief.pdf) | Search summary | Came up in the search for the memory speed. The 204.8 GB/s figure is from a retailer quoted in the same search, so confirm it here. |

These pages mostly cover graphics memory. The processor, memory and storage figures for training robots are rules of thumb. NVIDIA doesn't list RTX Spark laptops for GR00T, so they are never rated above "Fair" for it.

### AI model sizes

File sizes were read from each model's file list on Hugging Face, and memory use per word comes from each model's settings file there.

- [Phi-4 Mini](https://huggingface.co/unsloth/Phi-4-mini-instruct-GGUF)
- [Qwen3.5 4B](https://huggingface.co/unsloth/Qwen3.5-4B-GGUF)
- [Gemma 4 E4B](https://huggingface.co/unsloth/gemma-4-E4B-it-GGUF)
- [Qwen3-VL 8B](https://huggingface.co/unsloth/Qwen3-VL-8B-Instruct-GGUF)
- [Qwen3.5 9B](https://huggingface.co/unsloth/Qwen3.5-9B-GGUF)
- [Gemma 4 12B](https://huggingface.co/unsloth/gemma-4-12b-it-GGUF)
- [Mistral Small 3.2](https://huggingface.co/unsloth/Mistral-Small-3.2-24B-Instruct-2506-GGUF)
- [Devstral Small 2](https://huggingface.co/unsloth/Devstral-Small-2-24B-Instruct-2512-GGUF)
- [Qwen3 Coder 30B](https://huggingface.co/unsloth/Qwen3-Coder-30B-A3B-Instruct-GGUF)
- [Qwen3.5 122B](https://huggingface.co/unsloth/Qwen3.5-122B-A10B-GGUF)
- [Llama 3.1 8B](https://huggingface.co/unsloth/Llama-3.1-8B-Instruct-GGUF)
- [gpt-oss 20B](https://huggingface.co/unsloth/gpt-oss-20b-GGUF)
- [Gemma 4 26B](https://huggingface.co/unsloth/gemma-4-26B-A4B-it-GGUF)
- [Qwen3.8 27B](https://huggingface.co/unsloth/Qwen3.8-27B-GGUF)
- [Gemma 4 31B](https://huggingface.co/unsloth/gemma-4-31B-it-GGUF)
- [Qwen4 35B](https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF)
- [Llama 3.3 70B](https://huggingface.co/unsloth/Llama-3.3-70B-Instruct-GGUF)
- [Qwen3 Coder Next](https://huggingface.co/unsloth/Qwen3-Coder-Next-GGUF)
- [gpt-oss 120B](https://huggingface.co/unsloth/gpt-oss-120b-GGUF)
- [DeepSeek V4 Flash](https://huggingface.co/unsloth/DeepSeek-V4-Flash-GGUF)

### AI speed

| Source | How | What it says |
|---|---|---|
| [Apple: Mac mini with M6 and M5 Pro](https://www.apple.com/newsroom/2026/08/apple-unveils-a-more-powerful-mac-mini-featuring-the-all-new-m6-and-m5-pro/) | Search summary | Memory speed: M6 up to 170 GB/s, M5 Pro 307 GB/s. |
| [Apple: M6 and M5 Ultra announcement](https://apple.com/newsroom/2026/08/apple-introduces-m6-and-m5-ultra-for-a-big-leap-in-performance-and-ai-compute) | Search summary | M5 Ultra memory speed: 1.2 TB/s. |
| [Apple: Mac mini (2024) specs](https://support.apple.com/en-us/121555) | Read | M4 Pro memory speed: 273 GB/s. |
| [Apple: MacBook Neo specs](https://support.apple.com/126322) | Search summary | A18 Pro memory speed: 60 GB/s. |
| [Intel: Arc Pro B70 datasheet (PDF)](https://www.intel.com/content/dam/www/central-libraries/us/en/documents/2026-03/datasheet-b70-gpu.pdf) | Search summary | 32 GB of memory at 608 GB/s. |
| [NVIDIA: RTX Spark guide](https://docs.nvidia.com/rtx-spark/rtx-spark-porting-guide/0.1.0/overview.html) | Search summary | Memory speed: 300 GB/s. Another outlet says 273. |
| [Framework: 192 GB for local AI](https://frame.work/blog/what-192gb-changes-for-local-ai-on-the-framework-desktop) | Search summary | Ryzen AI Max+ PRO 495 memory speed: 273 GB/s, up from 256 on the earlier model. |
| [AIMultiple: DGX Spark tests](https://aimultiple.com/dgx-spark-alternatives) | Search summary | gpt-oss 120B on a DGX Spark: about 58.7 tokens a second. gpt-oss 20B on an RTX 5090: about 205. |
| [MindStudio: local models](https://www.mindstudio.ai/blog/run-local-llms-rtx-spark-laptop/) | Search summary | gpt-oss 120B on a DGX Spark: about 50.6 tokens a second. |
| [Phoronix: Ryzen AI Halo](https://www.phoronix.com/review/amd-ryzen-ai-halo/3) | Search summary | Writes at about the same speed as the DGX Spark. |

The speed estimates are checked against the DGX Spark and RTX 5090 results above. Other results can differ by 25% or more.

## Limits

- The products are a sample, not a full catalog, and prices are from one day.
- Ratings are guidance, not a guarantee. Check the requirements of the exact program or game.
- AI speeds are estimates. Results can differ by 25% or more.
- Tested by measuring layouts at many window sizes in a browser, not yet on physical phones or with a screen reader.
