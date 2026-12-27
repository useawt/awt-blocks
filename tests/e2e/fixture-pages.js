/**
 * Shared fixture pages for the browser gates.
 *
 * Three hand-curated pages — interactive widgets, forms, and content blocks —
 * created through the REST API at test time, so no seeded content is needed.
 * They are curated rather than a dump of every block: each block here carries
 * a real accessibility surface (a name, a role, a state, a contrast pair), so
 * a failure points at block code rather than at whatever a seeded page
 * happened to contain.
 *
 * Both `axe.spec.js` and `computed-styles.spec.js` render these, deliberately:
 * the two gates are complements over the SAME corpus — axe finds broken rules,
 * the snapshots find values that changed. Keeping one copy means a block added
 * here is covered by both, and neither can silently fall behind the other.
 */

const WIDGETS = `
<!-- wp:awt/section {"ariaLabel":"Interactive widgets"} -->
<!-- wp:awt/accordion -->
<!-- wp:awt/accordion-item {"title":"What is AWT?"} -->
<!-- wp:paragraph --><p>An accessibility-first block theme.</p><!-- /wp:paragraph -->
<!-- /wp:awt/accordion-item -->
<!-- wp:awt/accordion-item {"title":"Which components ship?"} -->
<!-- wp:paragraph --><p>Carbon Design System components.</p><!-- /wp:paragraph -->
<!-- /wp:awt/accordion-item -->
<!-- /wp:awt/accordion -->

<!-- wp:awt/faq-item {"question":"Does it work without JavaScript?"} -->
<!-- wp:paragraph --><p>The content is server-rendered and readable either way.</p><!-- /wp:paragraph -->
<!-- /wp:awt/faq-item -->

<!-- wp:awt/accordion -->
<!-- wp:awt/faq-item {"question":"Can questions sit in an accordion?"} -->
<!-- wp:paragraph --><p>They render as rows of the list the accordion draws.</p><!-- /wp:paragraph -->
<!-- /wp:awt/faq-item -->
<!-- wp:awt/faq-item {"question":"Do the rows stay flush?"} -->
<!-- wp:paragraph --><p>Each row ends where the next one starts, with nothing between them.</p><!-- /wp:paragraph -->
<!-- /wp:awt/faq-item -->
<!-- /wp:awt/accordion -->

<!-- wp:awt/tabs {"ariaLabel":"Product details"} -->
<!-- wp:awt/tab {"label":"Overview"} /-->
<!-- wp:awt/tab {"label":"Specifications"} /-->
<!-- wp:awt/tab {"label":"Reviews","disabled":true} /-->
<!-- wp:awt/tab-panel -->
<!-- wp:paragraph --><p>Overview panel.</p><!-- /wp:paragraph -->
<!-- /wp:awt/tab-panel -->
<!-- wp:awt/tab-panel -->
<!-- wp:paragraph --><p>Specifications panel.</p><!-- /wp:paragraph -->
<!-- /wp:awt/tab-panel -->
<!-- wp:awt/tab-panel -->
<!-- wp:paragraph --><p>Reviews panel.</p><!-- /wp:paragraph -->
<!-- /wp:awt/tab-panel -->
<!-- /wp:awt/tabs -->

<!-- wp:awt/tabs {"orientation":"vertical","ariaLabel":"Partnership options"} -->
<!-- wp:awt/tab {"label":"Referrer"} /-->
<!-- wp:awt/tab {"label":"Infrastructure"} /-->
<!-- wp:awt/tab {"label":"Reseller","disabled":true} /-->
<!-- wp:awt/tab-panel -->
<!-- wp:paragraph --><p>Referrer panel.</p><!-- /wp:paragraph -->
<!-- /wp:awt/tab-panel -->
<!-- wp:awt/tab-panel -->
<!-- wp:paragraph --><p>Infrastructure panel.</p><!-- /wp:paragraph -->
<!-- /wp:awt/tab-panel -->
<!-- wp:awt/tab-panel -->
<!-- wp:paragraph --><p>Reseller panel.</p><!-- /wp:paragraph -->
<!-- /wp:awt/tab-panel -->
<!-- /wp:awt/tabs -->

<!-- wp:awt/content-switcher {"ariaLabel":"View mode"} -->
<!-- wp:awt/content-switcher-item {"label":"List","value":"list"} /-->
<!-- wp:awt/content-switcher-item {"label":"Grid","value":"grid"} /-->
<!-- wp:awt/content-switcher-panel -->
<!-- wp:paragraph --><p>List view.</p><!-- /wp:paragraph -->
<!-- /wp:awt/content-switcher-panel -->
<!-- wp:awt/content-switcher-panel -->
<!-- wp:paragraph --><p>Grid view.</p><!-- /wp:paragraph -->
<!-- /wp:awt/content-switcher-panel -->
<!-- /wp:awt/content-switcher -->

<!-- wp:awt/modal-opener {"text":"Open the dialog","modalId":"axe-modal"} /-->
<!-- wp:awt/modal {"id":"axe-modal","heading":"Confirm deletion","label":"Account settings","primaryAction":"Delete","danger":true} -->
<!-- wp:paragraph --><p>This cannot be undone.</p><!-- /wp:paragraph -->
<!-- /wp:awt/modal -->

<!-- wp:awt/modal-opener {"text":"Open the form dialog","modalId":"axe-modal-form"} /-->
<!-- wp:awt/modal {"id":"axe-modal-form","heading":"Ask for a demo","primaryAction":"","secondaryAction":""} -->
<!-- wp:awt/form {"ariaLabel":"Demo request"} -->
<!-- wp:awt/text-input {"label":"Business email","name":"email_address","type":"email","required":true} /-->
<!-- wp:awt/button {"text":"Send","type":"submit"} /-->
<!-- /wp:awt/form -->
<!-- /wp:awt/modal -->

<!-- wp:awt/dropdown {"label":"Region"} /-->
<!-- wp:awt/menu-button {"label":"Actions","items":[{"label":"First action","value":"first"},{"label":"Second action","value":"second","disabled":true},{"label":"Read the guide","value":"guide","link":"/guide"}]} /-->
<!-- wp:awt/toggletip {"label":"Storage limits","ariaLabel":"About storage limits"} /-->
<!-- wp:awt/inline-set -->
<!-- wp:awt/tag {"text":"Nightly"} /-->
<!-- wp:awt/toggletip {"label":"Backup schedule","description":"Backups run at 02:00 in your region."} /-->
<!-- /wp:awt/inline-set -->
<!-- wp:awt/tooltip {"triggerText":"Retention","description":"Backups are kept for 30 days."} /-->
<!-- wp:awt/tile {"variant":"expandable","summary":"Deployment details"} -->
<!-- wp:paragraph --><p>Region, instance size, and rollout window.</p><!-- /wp:paragraph -->
<!-- /wp:awt/tile -->

<!-- Selectable tiles. A selectable tile is a checkbox or a radio drawn as a
     box, so its whole meaning lives in the accessibility tree - role, checked
     state, and (for a group) which of how many. Nothing about that is visible
     to a gate that reads markup or colour, which is why it is here. Two in a
     group and one standalone, because the group and the lone tile take
     different roles. -->
<!-- Grouped tiles live inside a Tile group, which is what makes them one
     choice: the fieldset and its legend are the only reason a screen reader can
     say WHAT is being chosen before listing the options. Kept as a group of two
     plus a lone tile below, because the two take different roles - the grouped
     ones are native radios, the lone one is role="checkbox". -->
<!-- wp:awt/tile-group {"label":"Instance size"} -->
<!-- wp:awt/tile {"variant":"selectable","groupName":"instance-size","value":"standard"} -->
<!-- wp:paragraph --><p>Standard instance</p><!-- /wp:paragraph -->
<!-- /wp:awt/tile -->
<!-- wp:awt/tile {"variant":"selectable","groupName":"instance-size","value":"large"} -->
<!-- wp:paragraph --><p>Large instance</p><!-- /wp:paragraph -->
<!-- /wp:awt/tile -->
<!-- /wp:awt/tile-group -->
<!-- Clickable tile. The only interactive tile variant no fixture carried, and
     the tile border added in 2026.09.0 applies to it as much as to the
     selectable ones. -->
<!-- wp:awt/tile {"variant":"clickable","href":"/docs"} -->
<!-- wp:paragraph --><p>Read the deployment guide.</p><!-- /wp:paragraph -->
<!-- /wp:awt/tile -->
<!-- wp:awt/tile {"variant":"selectable"} -->
<!-- wp:paragraph --><p>Enable nightly backups</p><!-- /wp:paragraph -->
<!-- /wp:awt/tile -->

<!-- The colour-scheme toggle's other two kinds. The icon-only kind is in the
     header on every page already; these two are not anywhere, and the whole
     reason this gate exists is that this control's accessible name and pressed
     state were wrong for weeks while every gate passed. Each kind names and
     announces itself differently, so one kind covered is not three. -->
<!-- wp:awt/color-scheme-toggle {"kind":"with-label"} /-->
<!-- wp:awt/color-scheme-toggle {"kind":"segmented"} /-->
<!-- /wp:awt/section -->
`;

const FORMS = `
<!-- wp:awt/section {"ariaLabel":"Forms"} -->
<!-- wp:awt/form {"legend":"Create an account","description":"All fields are required."} -->
<!-- wp:awt/text-input {"label":"Full name","name":"name","required":true,"helperText":"As it appears on your ID."} /-->
<!-- wp:awt/text-input {"label":"Email","name":"email","type":"email","required":true,"invalid":true,"invalidText":"Enter a valid email address."} /-->
<!-- wp:awt/text-input {"label":"Company","name":"company","warn":true,"warnText":"We could not verify this company."} /-->
<!-- wp:awt/password-input {"label":"Password","name":"password","helperText":"At least 12 characters."} /-->
<!-- wp:awt/password-input {"label":"Confirm password","name":"password2","invalid":true,"invalidText":"Passwords do not match."} /-->
<!-- wp:awt/text-area {"label":"Why are you signing up?","name":"reason"} /-->
<!-- wp:awt/select {"label":"Plan","name":"plan"} /-->
<!-- wp:awt/select {"label":"Region","name":"region","invalid":true,"invalidText":"Choose a region."} /-->
<!-- wp:awt/dropdown {"label":"Data center","name":"datacenter","helperText":"Closest to your users."} /-->
<!-- wp:awt/dropdown {"label":"Billing cycle","name":"cycle","required":true,"invalid":true,"invalidText":"Choose a billing cycle."} /-->
<!-- wp:awt/text-input {"label":"Account id","name":"account","value":"AC-4471","readonly":true} /-->
<!-- wp:awt/text-area {"label":"Terms you accepted","name":"terms","value":"Recorded at sign-up.","readonly":true} /-->
<!-- wp:awt/text-input {"label":"Legacy plan","name":"legacy","disabled":true} /-->
<!-- wp:awt/text-input {"label":"Carbon-styled field","name":"carbonlook","carbonDefault":true} /-->
<!-- wp:awt/text-input {"label":"Fluid field","name":"fluid","fluid":true} /-->
<!-- wp:awt/checkbox {"label":"Email me product updates","name":"updates"} /-->
<!-- wp:awt/checkbox {"label":"Select all regions","name":"regions","indeterminate":true} /-->
<!-- wp:awt/checkbox {"label":"I accept the terms","name":"terms","required":true,"invalid":true,"invalidText":"Accept the terms to continue."} /-->
<!-- wp:awt/radio-button-group {"legend":"Billing period","name":"billing"} -->
<!-- wp:awt/radio-button {"label":"Monthly","value":"monthly","checked":true} /-->
<!-- wp:awt/radio-button {"label":"Yearly","value":"yearly"} /-->
<!-- /wp:awt/radio-button-group -->
<!-- wp:awt/radio-button-group {"legend":"Contact method","name":"contact","invalid":true,"invalidText":"Choose a contact method."} -->
<!-- wp:awt/radio-button {"label":"Email","value":"email"} /-->
<!-- wp:awt/radio-button {"label":"Phone","value":"phone"} /-->
<!-- /wp:awt/radio-button-group -->
<!-- wp:awt/toggle {"label":"Two-factor authentication","name":"twofa","toggled":true} /-->
<!-- A field nobody typed a label into: new fields start empty, and an empty
     label falls back to the word the field used to start with, so the
     field still has a name. -->
<!-- wp:awt/text-input {"label":"","name":"nolabel"} /-->
<!-- Help with a field, as text that opens. -->
<!-- wp:details -->
<details class="wp-block-details"><summary>Where do I find my account id?</summary><!-- wp:paragraph -->
<p>It is on your invoice.</p>
<!-- /wp:paragraph --></details>
<!-- /wp:details -->
<!-- wp:awt/button {"text":"Create account","type":"submit","size":"md"} /-->
<!-- wp:awt/button {"text":"Cancel","kind":"secondary","size":"md"} /-->
<!-- wp:awt/button {"text":"Delete","kind":"danger","size":"md"} /-->
<!-- wp:awt/button {"text":"Learn more","kind":"ghost","size":"md"} /-->
<!-- /wp:awt/form -->
<!-- /wp:awt/section -->
`;

const CONTENT = `
<!-- wp:awt/hero {"heading":"Accessible by default","description":"Carbon components, paired light and dark."} /-->
<!-- wp:awt/section {"ariaLabel":"Content blocks"} -->
<!-- wp:awt/breadcrumb -->
<!-- wp:awt/breadcrumb-item {"text":"Home","href":"/"} /-->
<!-- wp:awt/breadcrumb-item {"text":"Docs","href":"/docs"} /-->
<!-- wp:awt/breadcrumb-item {"text":"Blocks","isCurrentPage":true} /-->
<!-- /wp:awt/breadcrumb -->

<!-- wp:awt/notification {"kind":"info","title":"Scheduled maintenance","subtitle":"Sunday 02:00 to 04:00 UTC."} /-->
<!-- wp:awt/notification {"kind":"success","title":"Saved","subtitle":"Your changes are live.","lowContrast":true} /-->
<!-- wp:awt/notification {"kind":"warning","title":"Storage almost full","subtitle":"92 percent used.","lowContrast":true} /-->
<!-- wp:awt/notification {"kind":"error","title":"Upload failed","subtitle":"The file is larger than 10 MB.","lowContrast":true} /-->
<!-- wp:awt/notification {"kind":"error","title":"Connection lost","subtitle":"Retrying.","variant":"toast"} /-->

<!-- wp:awt/tag {"text":"Stable","type":"green"} /-->
<!-- wp:awt/tag {"text":"Beta","type":"purple"} /-->
<!-- wp:awt/tag {"text":"Filterable","type":"blue","filter":true} /-->
<!-- wp:awt/tag {"text":"Outlined","type":"outline","filter":true} /-->
<!-- wp:awt/tag {"text":"High contrast","type":"high-contrast","filter":true} /-->
<!-- wp:awt/tag {"text":"Changelog","type":"cool-gray","href":"/docs/changelog"} /-->

<!-- wp:awt/data-table {"caption":"Services and owners","sortable":true,"zebra":true} /-->

<!-- wp:awt/list -->
<!-- wp:awt/list-item {"content":"Keyboard reachable"} /-->
<!-- wp:awt/list-item {"content":"Screen-reader labelled"} -->
<!-- wp:awt/list {"nested":true} -->
<!-- wp:awt/list-item {"content":"A name every control can be read by"} /-->
<!-- wp:awt/list-item {"content":"State announced, not only drawn"} -->
<!-- wp:awt/list {"nested":true} -->
<!-- wp:awt/list-item {"content":"Three levels deep, which is where indentation stops being obvious"} /-->
<!-- /wp:awt/list -->
<!-- /wp:awt/list-item -->
<!-- /wp:awt/list -->
<!-- /wp:awt/list-item -->
<!-- wp:awt/list-item {"content":"Visible focus"} /-->
<!-- /wp:awt/list -->

<!-- wp:awt/list {"type":"ordered"} -->
<!-- wp:awt/list-item {"content":"A numbered list that nests"} -->
<!-- wp:awt/list {"type":"ordered","nested":true} -->
<!-- wp:awt/list-item {"content":"A numbered sub-item"} /-->
<!-- /wp:awt/list -->
<!-- /wp:awt/list-item -->
<!-- wp:awt/list-item {"content":"And carries on afterwards"} /-->
<!-- /wp:awt/list -->

<!-- wp:awt/code-snippet {"code":"wp plugin activate awt-blocks","variant":"single"} /-->
<!-- wp:awt/link {"text":"Read the documentation","href":"/docs"} /-->
<!-- wp:awt/link {"text":"Read the release notes","href":"/releases","target":"_blank"} /-->
<!-- wp:awt/button {"text":"Open the demo","href":"/demo","target":"_blank","size":"md","iconName":"launch"} /-->
<!-- wp:awt/button {"text":"","href":"/demo","target":"_blank","size":"md","iconName":"launch","ariaLabel":"Open the demo site"} /-->
<!-- wp:paragraph --><p>A plain link typed into a paragraph, such as <a href="/docs">this one</a>, carries no design-system class — so it is the only way to cover difference D4.</p><!-- /wp:paragraph -->
<!-- wp:awt/stat {"value":"98%","heading":"Automated checks passed","level":"3"} /-->
<!-- wp:awt/testimonial {"quote":"It stopped being an afterthought.","authorName":"Maria S.","authorRole":"Design lead","href":"/case-studies/afterthought","linkText":"Read the case study","iconName":"launch"} /-->

<!-- wp:awt/feature-grid -->
<!-- wp:awt/tile -->
<!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Paired themes</h3><!-- /wp:heading -->
<!-- wp:paragraph --><p>Light and dark are designed together.</p><!-- /wp:paragraph -->
<!-- /wp:awt/tile -->
<!-- wp:awt/tile -->
<!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Keyboard first</h3><!-- /wp:heading -->
<!-- wp:paragraph --><p>Every control is reachable without a mouse.</p><!-- /wp:paragraph -->
<!-- A Link block INSIDE a tile. A tile is a box that holds content, so a link
     in one is ordinary text-flow content and must look like a link. This is
     here because the first version of D6 reset the underline on the tile class
     rather than on the anchor form of it, which stripped the underline from
     every link inside every tile - invisible to the gate, because no fixture
     tile held a link. (No backticks in this comment: the fixture is a JS
     template literal, so one would end the string.) -->
<!-- wp:awt/link {"text":"Read the keyboard guide","href":"/docs"} /-->
<!-- /wp:awt/tile -->
<!-- /wp:awt/feature-grid -->

<!-- Core body-copy blocks in sequence, so the editorial-rhythm defaults are
     covered by the computed-styles gate. core/list and core/preformatted had
     no default before 2026.09.0 and computed to a 0 bottom margin, so each sat
     flush against the block after it while the paragraphs around them kept
     24px. No fixture mixed a list with a paragraph, so nothing saw it. -->
<!-- wp:paragraph --><p>A paragraph before a list, to set the rhythm the list has to keep.</p><!-- /wp:paragraph -->
<!-- wp:list -->
<ul class="wp-block-list"><!-- wp:list-item --><li>First item</li><!-- /wp:list-item -->
<!-- wp:list-item --><li>Second item</li><!-- /wp:list-item --></ul>
<!-- /wp:list -->
<!-- wp:paragraph --><p>A paragraph directly after the list, which must not touch it.</p><!-- /wp:paragraph -->
<!-- wp:preformatted --><pre class="wp-block-preformatted">Preformatted text in the flow.</pre><!-- /wp:preformatted -->
<!-- wp:paragraph --><p>A paragraph directly after the preformatted block.</p><!-- /wp:paragraph -->
<!-- wp:code --><pre class="wp-block-code"><code>first line
second line</code></pre><!-- /wp:code -->
<!-- wp:verse --><pre class="wp-block-verse">A line of verse
and the next one</pre><!-- /wp:verse -->
<!-- wp:awt/code-snippet {"code":"npm run build","variant":"inline"} /-->

<!-- wp:awt/pricing-tile {"tierName":"Essentials","price":"0","pricePeriod":"forever","description":"The full component set.","ctaText":"Get started"} /-->
<!-- wp:awt/pagination {"totalPages":5,"currentPage":2,"baseUrl":"/docs"} /-->
<!-- /wp:awt/section -->

<!-- An inline snippet straight in the page, where the theme draws its chip
     with a pseudo-element. -->
<!-- wp:awt/code-snippet {"code":"npm run test","variant":"inline"} /-->

<!-- A hero in the current format, with a tag above its heading. The hero took
     no tag at first, so typing /tag inside one offered nothing. -->
<!-- wp:awt/hero {"version":2} -->
<!-- wp:awt/tag {"text":"New","type":"blue"} /-->
<!-- wp:heading {"className":"awt-hero__heading"} -->
<h2 class="wp-block-heading awt-hero__heading">A hero with a tag</h2>
<!-- /wp:heading -->
<!-- wp:paragraph {"className":"awt-hero__description"} -->
<p class="awt-hero__description">The tag sits above the heading.</p>
<!-- /wp:paragraph -->
<!-- /wp:awt/hero -->
`;

/* Markup an author wrote by hand, in a Custom HTML block.

   Imported sites lean on this block heavily — one post carries 18 tables that
   way — and the theme styles what is inside it: form controls, tables, lists,
   headings. None of that had a fixture, so the front end went unstyled for two
   rounds without a gate noticing, and the first attempt at a wider scope
   flattened the focus ring on controls that style themselves. Both are gate
   failures here now. */
const HANDWRITTEN = `
<!-- wp:awt/section {"ariaLabel":"Hand-written markup"} -->
<!-- wp:html -->
<h2>A heading in hand-written markup</h2>
<p>A paragraph, followed by a list with no class on it.</p>
<ul>
<li>First item</li>
<li>Second item</li>
</ul>
<table>
<tbody>
<tr><th>Component</th><th>Result</th></tr>
<tr><td>Text input</td><td>Passed</td></tr>
<tr><th>Row header</th><td>Passed</td></tr>
</tbody>
</table>
<form action="#" method="post">
<label for="hw-name">Your name</label>
<input type="text" id="hw-name" name="hw-name">
<label for="hw-email">Email</label>
<input type="email" id="hw-email" name="hw-email">
<label for="hw-topic">Topic</label>
<select id="hw-topic" name="hw-topic"><option>Support</option><option>Sales</option></select>
<label for="hw-message">Message</label>
<textarea id="hw-message" name="hw-message" rows="3"></textarea>
<label><input type="checkbox" name="hw-news"> Send me product news</label>
<label><input type="radio" name="hw-plan" value="free"> Free</label>
<label><input type="radio" name="hw-plan" value="paid"> Paid</label>
<button type="submit">Send</button>
</form>
<!-- /wp:html -->

<!-- wp:html -->
<style>.awt-widget-table { border-collapse: separate; } .awt-widget-table th { background: #1a263b; color: #fff; padding: 2px; } .awt-widget-search { border: 1px solid #1a263b; padding: 4px; } .awt-widget-clear { background: #1a263b; color: #fff; border: 0; min-height: 24px; min-width: 24px; } .awt-widget-search:focus-visible, .awt-widget-clear:focus-visible { outline: 3px solid #1a263b; outline-offset: 1px; } @media (prefers-color-scheme: dark) { .awt-widget-search:focus-visible, .awt-widget-clear:focus-visible { outline-color: #ffffff; } }</style>
<label for="awt-widget-q">Search the widget</label>
<input type="text" id="awt-widget-q" class="awt-widget-search">
<!-- A field the widget's own stylesheet says nothing about. It has to take
     the theme's field styling, while the classed one above keeps the widget's
     — the partner portal shipped a day with its fields at the browser's
     default because the two were not told apart. -->
<label for="awt-widget-note">A field the widget does not style</label>
<input type="text" id="awt-widget-note">
<button type="button" class="awt-widget-clear">Clear</button>
<table class="awt-widget-table">
<tbody>
<tr><th>Plan</th><th>Price</th></tr>
<tr><td>Standard</td><td>1980</td></tr>
</tbody>
</table>
<!-- /wp:html -->

<!-- wp:quote -->
<blockquote class="wp-block-quote">
<!-- wp:paragraph --><p>A quote block, which Carbon ships no component for.</p><!-- /wp:paragraph -->
</blockquote>
<!-- /wp:quote -->

<!-- WordPress's Table block: its figure scrolls sideways, so the theme makes
     it a tab stop named by the caption (inc/core-table.php), and the Stripes
     style takes the zone's layer colour. -->
<!-- wp:table {"className":"is-style-stripes"} -->
<figure class="wp-block-table is-style-stripes"><table><thead><tr><th>Plan</th><th>Price</th></tr></thead><tbody><tr><td>Standard</td><td>1980</td></tr><tr><td>Plus</td><td>2980</td></tr></tbody></table><figcaption class="wp-element-caption">Plans and prices</figcaption></figure>
<!-- /wp:table -->
<!-- /wp:awt/section -->
`;

/* A page behind a password, so the form core prints for it is covered.

   Nothing on it matters except the form: WordPress replaces the content with
   its own markup. It is here because that form is core markup sitting in the
   post content rather than inside a block, so every scope written for block
   content misses it — which is how it went unstyled for a day, behind a
   comment asserting core's form had rules of its own. */
const PASSWORD_PROTECTED = `
<!-- wp:paragraph --><p>Behind the password.</p><!-- /wp:paragraph -->
`;

/* WordPress's own form blocks, which the theme dresses like hand-written
   forms (theme.css) and whose buttons theme.json draws as Carbon's primary
   button. Comments are open on this page, so the comment form renders; the
   focus gate walks it logged out, with the Login/out form and the "Save my
   name" checkbox. The h2 is there because the comment form's own title is an
   h3, as on any page where WordPress's Comments block puts it under an h2. */
const CORE_FORMS = `
<!-- wp:search {"label":"Search","buttonText":"Search","buttonPosition":"button-inside"} /-->
<!-- wp:search {"label":"Search the docs","buttonText":"Search"} /-->
<!-- wp:loginout {"displayLoginAsForm":true} /-->
<!-- wp:archives {"displayAsDropdown":true} /-->
<!-- wp:categories {"displayAsDropdown":true} /-->
<!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button -->
<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="#core-button">A WordPress button</a></div>
<!-- /wp:button -->
<!-- wp:button {"className":"is-style-outline"} -->
<div class="wp-block-button is-style-outline"><a class="wp-block-button__link wp-element-button" href="#core-outline">An outline button</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons -->
<!-- wp:heading -->
<h2 class="wp-block-heading">Comments</h2>
<!-- /wp:heading -->
<!-- wp:post-comments-form /-->
`;

const PAGES = [
	{ key: 'widgets', title: 'gate — interactive widgets', content: WIDGETS },
	{ key: 'forms', title: 'gate — forms', content: FORMS },
	{ key: 'content', title: 'gate — content blocks', content: CONTENT },
	{
		key: 'handwritten',
		title: 'gate — hand-written markup',
		content: HANDWRITTEN,
	},
	{
		key: 'core-forms',
		title: 'gate — WordPress form blocks',
		content: CORE_FORMS,
		comments: true,
	},
	{
		key: 'password',
		title: 'gate — password protected',
		content: PASSWORD_PROTECTED,
		password: 'gate',
	},
];

module.exports = {
	PAGES,
	WIDGETS,
	FORMS,
	CONTENT,
	HANDWRITTEN,
	PASSWORD_PROTECTED,
};
