# Changelog

<!-- Authoring format (parsed by scripts/release.js at release time — see the
     Stage 1 spec, "Changelog communication"):

     ## <version> (<YYYY-MM-DD>)   older headings use an em dash; both parse
     ### [Severity]        one of: [Security] [A11y] [Breaking] [New] [Improvement]
     - One entry per bullet.

     markdownlint enforces the structure in CI. Newest release first.
     The Unreleased section accumulates entries between releases. -->

## Unreleased

### [A11y]

- Screen readers no longer list an extra, unnamed landmark around the Side nav block.
- Two side navigations on one page no longer share an ID.
- Screen readers no longer announce the Side nav divider inside the list of links.
- A disabled Link block can no longer be reached with the Tab key or followed.
- Code snippets that scroll have their own numbered names when a page has more than one.
- The Code snippet's copy button, the Password input's show button, the Color scheme toggle and the
  Side nav keep their default names when the label setting is empty.
- Password input and Radio button keep their default label when the label is empty.
- The arrow keys, Home and End skip disabled segments in the Content switcher.
- A Menu button leaves out items with no label, and is not shown when it has no items.
- A Menu button's menu and a Dropdown's list stay on the screen and scroll when there is not enough
  room.
- Escape closes only what is on top of a Modal: another modal, a menu, a list or a tooltip.
- Escape hides a Tooltip that was opened with the mouse.
- The Tab key stays inside a Modal that ends in radio buttons.
- A Modal whose ID has spaces keeps its accessible name.
- Screen readers say when a Modal's primary button opens a new tab.
- A Content switcher or Tabs inside a panel of another one keeps its first segment or tab selected
  and can be reached with the Tab key.
- A link to a part of the same page closes the header menu or dropdown it is in.
- Closing a Modal that a link opened returns focus to the link.
- A link or button inside a selectable Tile can be used with the keyboard, and the editor warns that
  screen readers cannot reach it there.
- A clickable or selectable Tile with only a picture in it is named by the picture's alt text and
  caption.
- Tabs scroll without motion for visitors who prefer reduced motion.
- A Toggletip or Tooltip with no description shows only its text, with no button that opens an empty
  box.
- On right-to-left sites (Arabic, Hebrew), a Toggle that is on shows its knob, a checked Checkbox
  shows a whole tick, and a Toggletip and a Code snippet's "Copied" message stay on the screen.
- On right-to-left sites, the Left and Right arrow keys in Tabs and the Content switcher go the way
  they point, and the buttons that scroll Tabs work.

### [New]

- The Form block's Legend has a heading level setting.

### [Improvement]

- The Footer section and Side nav section blocks no longer show an Icon setting, which had no effect.
- A Side nav link set to always be marked as the current page is marked in the editor too.
- The Accessibility panel shows the accessible name that a Toggletip and a Tooltip have on the page.
- The Role setting in the Accessibility panel works for Notifications. It is no longer shown on blocks
  that need their own role: Modal, Tab and its panel, the parts of a Content switcher, and some kinds
  of Data table, Tile and Color scheme toggle.
- The accessibility checks in the editor now flag a Link block that shows only an icon and has no
  accessible name.
- The Pagination block's preview in the editor shows the same page links as the published page.
- Current page 0 in the Pagination block's settings marks the page being viewed as current.
- Importing data into a Data table keeps its yes/no columns and its default sort column when their
  headings stay the same.
- Code in the Code snippet block reads left to right on right-to-left pages.
- In the editor, clicking a Content switcher inside a panel no longer changes the outer one.
- Menu button items with a link are real links and can be opened in a new tab.
- A Modal no longer closes when text selected in it is dragged past its edge.
- A link in a Modal to a part of the same page closes the modal and goes there.
- An image set to enlarge on click can be used and closed inside a Modal.
- When two Modals have the same ID, a button opens only the first one, and the accessibility checks
  in the editor flag the other.
- The page behind a Modal stays still when a second modal opened from it is closed.
- The editor warns about every kind of link inside a clickable Tile, and draws the tile as plain, as on
  the page.
- A clickable Tile stays in one piece when a link inside it has no address.
- A clickable Tile with no address is a plain tile.
- Two Tile groups are two separate choices, also when their tiles have the same group name.
- The Spacing setting works on tiles in a Tile group.
- A Tile group, a Toggletip and WordPress's Details block can be added inside a Form.
- The Submit button in a new Form sends the form.
- Sending a Form opens a Details block that has a field to fix in it.
- The Placement setting of the Toggletip block lists its choices in plain words.
- Pressing Enter in a Toggletip's label no longer adds a line break.
- Spaces and lines in the Accordion, Tabs, Tag, Notification and Text input blocks are on the correct
  side on right-to-left sites.

## 2026.12.5 (2026-12-22)

### [A11y]

- Checkbox and Radio button group show their Invalid message under the field, with an error icon.

### [Improvement]

- Text area, Password input, Select and Dropdown blocks can be added inside a Form.
- The Dropdown block has a Required setting.

## 2026.12.4 (2026-12-21)

### [New]

- A link to a page that ends in # and a Modal's ID opens that modal when the page loads.

## 2026.12.3 (2026-12-20)

### [Improvement]

- Data table columns sort numbers and dates by value, also when a number sits inside text.

## 2026.12.2 (2026-12-19)

### [A11y]

- Links in Data table cells that open in a new tab say so to screen readers.

## 2026.12.1 (2026-12-19)

### [Improvement]

- Clicking a Pricing tile's button text in the editor lets you edit it.
- Clicking the label of a Text input, Password input, Text area, Select, Checkbox, Radio button or
  Toggle in the editor lets you edit it.
- If you add a Side nav to a post or page, the editor shows it where the text starts, without a
  grey box, and keeps it visible when the editor is narrow.

## 2026.12.0 (2026-12-19)

### [Improvement]

- If you add a Side nav to a post or page, its links now move into the header menu on small
  screens.
- On tablets, Side nav links no longer cover the page: the header shows its menu button instead.

## 2026.11.1 (2026-11-18)

### [Improvement]

- Shift with an arrow key selects text in AWT blocks instead of whole blocks, and in a Data table
  the selection stays in the cell.
- Data table columns keep their widths while you type in the editor.

## 2026.11.0 (2026-11-05)

### [Improvement]

- A header action set to "icon with label" no longer runs over the next action in older browsers.

## 2026.10.16 (2026-10-25)

### [Improvement]

- Accessibility checks count the headings of Accordion item, FAQ question, Pricing tile and Form
  blocks when they check heading levels.

## 2026.10.15 (2026-10-25)

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the AWT theme, which has
  changes in this release.

## 2026.10.14 (2026-10-25)

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the AWT theme, which has
  changes in this release.

## 2026.10.13 (2026-10-23)

### [Improvement]

- If you leave both button labels of a Modal empty, your site no longer shows an empty bar and extra
  space under the content.

## 2026.10.12 (2026-10-21)

### [A11y]

- Various accessibility improvements. Details: <https://useawt.com/accessibility/>
- In Accordion block, each section title is a heading: Heading 3 unless you choose another level.
- In Tooltip block, the trigger text has a dotted underline.
- In selectable Tile blocks outside a group, the icon is an empty box until the tile is selected.

## 2026.10.11 (2026-10-16)

### [A11y]

- In Tag block with Filter on, the dismiss button removes the tag and moves focus to the next
  control, and screen readers hear which tag it removes.
- In sortable Data table blocks, screen readers name each column by its label alone, such as "Name",
  not "Sort by Name" and the sort instructions.
- In sortable Data table blocks, the sort announcements are translated, and with more than one table
  on a page, only the table you sorted announces it.
- In Code snippet block, a snippet is a stop for the Tab key only while its code is too wide or too
  long to show, and screen readers then hear it as a region named "Code snippet".
- In Code snippet block, Copy shows a "Copied" tooltip beside the button for two seconds, and screen
  readers announce it. The button keeps its name.

## 2026.10.10 (2026-10-15)

### [A11y]

- In Notification block, screen readers read its type, such as "Warning:", before its title.
- In Safari, lists in the List, Accordion, Breadcrumb, Pagination, Side navigation and footer blocks
  are announced as lists, with their number of items.

## 2026.10.9 (2026-10-14)

### [A11y]

- In Toggle block, screen readers no longer read the On/Off text as part of its name.
- In Menu button block, screen readers announce each item as a menu item with its position.
- In the header navigation, screen readers announce a submenu as a button that shows its links, not
  as a menu.
- In Tag block, a label too long for the tag shows its full text on hover, and in a tooltip that
  opens from the keyboard or by touch.
- If you set an accessible name in a block's Accessibility panel, screen readers now announce it on
  the block's field, button or code area.

### [Improvement]

- On sites with WordPress debugging on, a new Hero no longer shows its heading and description twice.

## 2026.10.8 (2026-10-13)

### [A11y]

- In Tabs block, better support for disabled tabs on arrow key navigation.
- In Dropdown block, improved support for screen readers' communication of states.
- Improved accessibility in Safari.
- Better focus handling in Safari.
- Further Safari improvements.
- Improved display of Dropdown blocks with error states with an icon.

## 2026.10.7 (2026-10-12)

### [A11y]

- If you add a Button, Link, Tag, Modal opener, Menu button, Tooltip, Notification or Statistic and
  leave it without text, your site doesn't show it.
- If you leave a form field's label or a Modal's heading empty, your site shows a default one, such
  as "Label" or "Modal heading".

### [Improvement]

- You can add a Tag to a Hero.
- New blocks start empty and show a hint.
- Ability to quickly add the same type of blocks by pressing Enter: Tag, Button, Link and Modal
  opener.
- Enter no longer adds a second line to block labels and headings.
- A new Checkbox, Toggle or Menu button puts the cursor in its label.
- Typing in a Select or Dropdown's options stays where the cursor is.

## 2026.10.6 (2026-10-11)

### [Improvement]

- The plugin's "View details" window opens when update checks are off.

## 2026.10.5 (2026-10-08)

### [Improvement]

- The "Mark as decorative" checkbox lines up with the other block settings.
- The steps for updating AWT Blocks by hand name the "Add Plugin" button your version of WordPress
  shows.

## 2026.10.4 (2026-10-08)

### [A11y]

- Image: on WordPress 6.6 to 7.0 you can now tick "Mark as decorative", and the mark stays when you update
  to WordPress 7.1.

## 2026.10.3 (2026-10-08)

### [Improvement]

- The contrast check in the Color panel and the accessibility checks now judge colors in light and dark
  mode, the way your site shows them, and say which mode fails.

## 2026.10.2 (2026-10-07)

### [New]

- Data table: type straight into the table's cells. The block toolbar adds and removes rows and columns, and
  imports data you paste: CSV (commas, semicolons or tabs, so a spreadsheet copy works), an HTML table, a
  Markdown table, or rows separated by |. This replaces the Headers and Rows boxes in the sidebar.

## 2026.10.1 (2026-10-05)

### [Improvement]

- When a visitor picks an option in the Dropdown block, it now fires a `change` event on its form field and an
  `awt:dropdown-change` event with the option's value and label.

## 2026.10.0 (2026-10-03)

### [New]

- WordPress's List, Table and Code blocks can now be turned into AWT's List, Data table and Code snippet blocks, and
  back, from the block toolbar's Transform to menu.

### [Improvement]

- Every AWT block has its own icon in the block inserter, the block toolbar and List View.

## 2026.09.42 (2026-09-30)

### [Improvement]

- The Data table block's Default sort column list shows column names as plain text, such as `&` instead of
  `&amp;`.
- In Safari, clicking or tapping an item in a Header menu dropdown now opens its link.

## 2026.09.41 (2026-09-29)

### [A11y]

- Links from blocks that open in a new tab now have specific screen reader adaptations, which make it clear
  that the click causes a context change by opening a new tab.
- A Header navigation block with no links in it now shows nothing, instead of an empty menu.

## 2026.09.40 (2026-09-29)

### [A11y]

- The Content switcher, Tabs, Toggletip, Side nav and Header menu blocks put their aria-label only on the
  element it names. It was also copied onto the block's outer element.
- Screen readers now read the current page in the Pagination block as, for example, "Page 2, current page".

## 2026.09.39 (2026-09-28)

### [Improvement]

- A Toggletip can now go in an Inline set.
- A button, tag, link, icon, modal opener or toggletip added straight to a page
  now arrives in an Inline set, so it lines up with the text on wide screens.

## 2026.09.38 (2026-09-27)

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the AWT theme, which has
  changes in this release.

## 2026.09.37 (2026-09-26)

### [Improvement]

- WordPress no longer wrongly says the plugin is untested on minor WordPress
  updates, such as 7.1.2.

## 2026.09.36 (2026-09-26)

### [Improvement]

- Text improvements to admin pages and authoring experience.
- Other small improvements.

## 2026.09.35 — 2026-09-23

### [Improvement]

- Images you crop in the Media Library now show cropped everywhere, including
  as featured images.

## 2026.09.34 — 2026-09-23

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.33 — 2026-09-23

### [Improvement]

- Blocks now share one copy of the styles they have in common instead of each
  carrying its own, so a page loads far less CSS.
- The files AWT loads in the editor are now compressed.

## 2026.09.32 — 2026-09-22

### [Improvement]

- AWT Blocks no longer installs updates by itself on a site that is many
  releases behind. Those sites need to be updated manually.
- AWT Blocks only installs update packages published on AWT's own GitHub
  releases.

## 2026.09.31 — 2026-09-21

### [Improvement]

- If AWT Blocks is installed in a folder with a different name than the one
  updates install into, it no longer tries to update itself.

## 2026.09.30 — 2026-09-21

### [New]

- AWT Blocks now keeps itself up to date, alongside the AWT theme. New
  versions install three days after they are released; one that comes with
  changes that could affect your site waits for you.

## 2026.09.29 — 2026-09-20

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.28 — 2026-09-20

### [Improvement]

- The Indent and Outdent buttons on a list item name their keyboard shortcut
  and where it works: Tab and Shift+Tab indent from the start of an item.

## 2026.09.27 — 2026-09-20

### [New]

- List items can be indented. Press Tab to make an item part of the one above
  and Shift+Tab to move it back out, or use the two buttons in the block
  toolbar. Sub-lists take the numbering and text size of the list they sit in.

## 2026.09.26 — 2026-09-20

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.25 — 2026-09-20

### [New]

- List block: a "Text (comma separated values)" data source that turns each
  comma-separated value into its own list item.

## 2026.09.24 — 2026-09-20

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.23 — 2026-09-20

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.22 — 2026-09-19

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.21 — 2026-09-19

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.20 — 2026-09-19

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.19 — 2026-09-19

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.18 — 2026-09-19

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.17 — 2026-09-19

### [A11y]

- Vertical tabs become a row of tabs on a narrow screen. They kept a fixed
  sidebar at every screen size, so on a phone the panel ran off the side of the
  screen and the page scrolled sideways.

### [Breaking]

- Vertical tabs wrap their tab list in the same element horizontal tabs use.
  Custom CSS that targeted the list as a direct child of the block needs
  updating.

## 2026.09.16 — 2026-09-18

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.15 — 2026-09-18

### [Improvement]

- The page search fits the block settings column. Part of it sat off the edge
  of the panel, including the button that applies a typed address.

## 2026.09.14 — 2026-09-18

### [Improvement]

- Blocks that take a link let you search for a page and pick it, instead of
  asking you to paste the address. Typing an address or an anchor still works.

## 2026.09.13 — 2026-09-18

### [Breaking]

- A new list item starts empty instead of holding the word "Item". A list item
  saved without text of its own no longer shows "Item" on the page.

## 2026.09.12 — 2026-09-10

### [Improvement]

- An accordion now takes FAQ question blocks, so you can add, duplicate and
  drag one into it.

## 2026.09.11 — 2026-09-10

### [Improvement]

- A FAQ question inside an accordion no longer leaves a gap under its row, so
  the highlight covers the whole row on hover and on focus.

## 2026.09.10 — 2026-09-10

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.9 — 2026-09-10

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.8 — 2026-09-09

### [New]

- Testimonials can link to their source. Set a URL, the link text, whether it
  opens in a new tab, an optional trailing icon, and a rel value if you need
  one. The link sits with the name and role, under the quote.

## 2026.09.7 — 2026-09-09

### [A11y]

- Ticking "Mark as decorative" on an image now clears the accessibility
  check's "Image is missing alt text" error. The check ignored it, so the fix
  it asked for could not be made.
- Cover and Media & Text now have the same "Mark as decorative" checkbox the
  Image block has.

### [Improvement]

- The alt text help now names the page it links to, and says what to do
  instead of leaving alt text empty.

## 2026.09.6 — 2026-09-09

### [Improvement]

- No changes in the plugin itself. It carries the same version number as the
  AWT theme, which has changes in this release.

## 2026.09.5 — 2026-09-09

### [Improvement]

- You can now put a Modal opener inside an Inline set or a Hero, so a row of
  calls to action can mix buttons that open a dialog with buttons that follow
  a link.
- A new Inline set arrives with its two buttons labelled "Primary action" and
  "Secondary action" again. Both read "Button".

## 2026.09.4 — 2026-09-09

### [Breaking]

- The size you pick for a Modal opener or a Menu button now changes the
  button, in the editor and on the page. Both stayed at the largest size
  whatever you chose. Each button carries one more class to do it, so custom
  CSS written against the old markup is worth checking.

## 2026.09.3 — 2026-09-08

### [Improvement]

- The header collapses to the menu button when the menu outgrows a header that
  is contained to the content width, not only when it outgrows the screen.
- A modal opens in the colours of the page, not of the section it was added
  to. One added inside a dark section opened dark on a light site.
- Every icon now previews in the editor. Some icons drew a blank space there
  while the published page showed them correctly.
- The editor shows the same external-link icon on a Footer link that the page
  does, instead of a typed arrow.

## 2026.09.2 — 2026-09-08

### [Improvement]

- A Section set wider than the content width now gets that width, on the page
  and in the editor. Picking "Wide" on a section in a page's content changed
  nothing, because the page layout was holding it to the content width.

- A Section's Content and Wide widths now follow the site's own layout
  settings instead of fixed sizes, so a section lines up with the page title
  and the breadcrumb above it. Narrow and Reading are unchanged — those are
  measures for text, not the page's layout.

- The Testimonial block's Attribution style now takes effect in the editor. The
  page laid the name and role out as chosen; the editor always showed them
  stacked.

### [A11y]

- The header now collapses to the menu button when the navigation does not
  fit, instead of at a fixed screen width. A long menu used to overflow — items
  wrapping and the last button cut off by the edge of the screen — while a short
  one was hidden behind the menu button with room to spare.
- Text typed into a URL field no longer becomes a broken link. On the Link,
  Button and Tile blocks, "Read more" in the URL field was turned into a link
  to a web address of that name; now nothing links to it, and the editor says
  the field does not hold an address.
- A clickable Tile that has a link inside it now renders as a plain tile, with
  that link still working. A link cannot contain another link, and browsers
  broke the tile apart when it did — the tile split in two with an empty box
  between and the link loose underneath. The editor now says so while you are
  building it.

## 2026.09.1 — 2026-09-08

### [A11y]

- Tabs now show the first tab's panel before any script runs, so the content is
  readable without JavaScript. Each tab is also linked to its panel in the
  markup rather than only after the page loads.
- A modal with no primary action label no longer renders an empty button. Leave
  the label blank when the modal holds a form with its own submit button.
- Keyboard focus now stays inside an open modal. A control the modal held but
  Tab could not reach — a hidden field taken out of the tab order — used to let
  focus walk out into the page behind it.
- A modal's dark overlay now covers the whole screen. It could sit slightly
  down the page, or be cropped to the content width when the modal was placed
  directly on a page.

### [Improvement]

- A style change now reaches people who have visited the site before. Block
  stylesheets were served under a web address that never changed, so a browser
  or host that had cached one kept serving the old file.

### [Breaking]

- The Tabs block's markup changed: the first usable tab renders selected and its
  panel renders visible.

## 2026.09.0 — 2026-09-03

### [A11y]

- Selectable and clickable tiles now have a visible border, so you can see the
  shape of the control before you choose it. Plain content tiles are unchanged.
  A "Carbon default" switch on the tile turns the border off.
- The fluid text field now previews in the editor the way it publishes.

### [New]

- WordPress now tells you when a new version of AWT Blocks is out, on
  Dashboard, Updates. You still install it yourself.

### [Improvement]

- Block descriptions, settings labels and help text across the editor are now
  written in plain language. The block spacing control is now "Space below",
  and lists its sizes in pixels first.

### [Breaking]

- Lists and preformatted blocks now get the same 24px gap below them as
  paragraphs. Before, they sat flush against the next block.

## 2026.08.0 — 2026-08-25

The first public release of AWT Blocks.

### [New]

- **First release.** The Carbon Design System as WordPress blocks — 58 of them,
  from buttons and form fields to tabs, accordions, data tables, notifications
  and modals.
- An accessibility checker in the editor that flags WCAG 2.2 AA problems while
  you write, plus an Accessibility panel on every block.
- Each block loads only its own CSS, so a page carries the styles it uses and
  nothing more.
- Carbon's spacing scale on core WordPress blocks, so ordinary paragraphs and
  headings line up with everything else.
- A per-page language setting, for a page written in a different language from
  the rest of the site.
- Forms that submit: put a Button inside a Form block and turn on **Submit the
  form**.
- **Tile group**, a new block that turns selectable tiles into one real choice
  with a heading saying what is being chosen.
- Licensed GPLv3 or later. That matters only if you redistribute the plugin or
  build on its code — using it on your site is unaffected.

### [A11y]

- Dropdown works from the keyboard the way a dropdown should: arrow keys move
  the highlight, Home and End jump to the ends, Enter picks, Escape closes. Type
  a letter to jump to a choice.
- Selectable tiles sharing a group name are one real radio group. One press of
  Tab reaches the whole group, the arrow keys move between tiles, and the choice
  submits with the form.
- Text and Password fields show their error message under the field. It used to
  be written into the page for screen readers but never displayed, so anyone
  filling the form in by eye saw a red outline and no explanation.
- Select shows an error icon as well as the red outline, and screen readers now
  count its options correctly.
- Wide data tables and code snippets can be scrolled with the keyboard, and say
  which one you have entered.
- A checkbox set to **Indeterminate** really is partially checked — it shows the
  dash, and screen readers say so.
- The light/dark toggle names the mode it switches to, says whether that mode is
  on, announces the change, and keeps several toggles on one page in step.
- Modal: leaving the second button's label empty removes the button instead of
  drawing an empty one.
- A Statistic's label is plain text rather than a heading, so statistics stop
  creating heading-level skips.
- A Notification's close button works on the published page.
- Breadcrumbs, a lone FAQ question, and side navigation sections all announce
  correctly to screen readers.
