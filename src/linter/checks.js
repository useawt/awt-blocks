/**
 * AWT accessibility linter — engine + Wave A checks.
 *
 * These are PURE functions: each takes a flat block list (+ optional context)
 * and returns an array of findings. No `@wordpress/*` imports, so the logic is
 * unit-testable with plain block-shaped fixtures and carries no editor coupling.
 *
 * A block fixture is `{ name, clientId, attributes, innerBlocks }`.
 * A finding is `{ clientId|null, checkId, severity, title, description, pageLevel? }`.
 *
 * Wave A (MVP) check IDs (see Stage 1 spec §4 — the locked 13-check registry):
 *   1  Missing image alt text                 (Error)
 *   2  Heading-level skips                     (Error)
 *   4  Empty image-only links                  (Error)
 *   5  Non-descriptive link text               (Warning)
 *   6  Missing document lang                   (Error, page-level)
 */

import { ratio } from './wcag';
import {
	surfaces,
	colorIn,
	hasOwnText,
	ancestorsFromTree,
	modeSuffix,
} from './surfaces';

export const SEVERITY = { ERROR: 'error', WARNING: 'warning', INFO: 'info' };

// #5 trigger list — matched as a link's FULL text in isolation (case-insensitive,
// trailing punctuation stripped). Surrounding context exempts these words.
export const NON_DESCRIPTIVE_LINK_TEXT = [
	'click here',
	'read more',
	'learn more',
	'more',
	'show',
	'play',
	'download',
	'order',
	'buy',
];

/**
 * Depth-first flatten of the block tree into render order.
 * @param {Array} blocks Block list to flatten.
 * @param {Array} out    Accumulator.
 */
export function flatten( blocks, out = [] ) {
	if ( ! Array.isArray( blocks ) ) {
		return out;
	}
	for ( const b of blocks ) {
		if ( ! b ) {
			continue;
		}
		out.push( b );
		if ( b.innerBlocks && b.innerBlocks.length ) {
			flatten( b.innerBlocks, out );
		}
	}
	return out;
}

function attr( b, key, fallback ) {
	return b && b.attributes && b.attributes[ key ] !== undefined
		? b.attributes[ key ]
		: fallback;
}

// Rich-text attributes per block — every attribute whose value is author-written
// HTML prose (RichText). The text checks (#5, #10, #16, #17) scan these, so a
// link, line break, or highlight inside e.g. a hero description is judged the
// same as one inside a paragraph. Keep in sync when a block gains a RichText
// prose field. (Single-line label-ish fields are included where inline formats
// are possible; pure identifiers/URLs are not.)
export const RICH_TEXT_ATTRS = {
	'core/paragraph': [ 'content' ],
	'core/heading': [ 'content' ],
	'core/list-item': [ 'content' ],
	'core/quote': [ 'value', 'citation' ],
	'awt/hero': [ 'eyebrow', 'heading', 'description' ], // v1 legacy attrs; v2 heroes use real inner blocks
	'awt/stat': [ 'heading', 'description' ],
	'awt/testimonial': [ 'quote', 'authorName', 'authorRole', 'authorOrg' ],
	'awt/pricing-tile': [ 'tierName', 'description' ],
	'awt/notification': [ 'title', 'subtitle', 'caption' ],
	'awt/faq-item': [ 'question' ],
	'awt/accordion-item': [ 'title' ],
	'awt/tooltip': [ 'description' ],
	'awt/toggletip': [ 'description' ],
	'awt/modal': [ 'heading' ],
	'awt/tile': [ 'summary' ],
};

/**
 * The block's rich-text HTML chunks (empty array for non-text blocks).
 * @param {Object} b Block object.
 */
function richTextHtml( b ) {
	const keys = RICH_TEXT_ATTRS[ b.name ];
	if ( ! keys ) {
		return [];
	}
	const out = [];
	for ( const key of keys ) {
		const v = attr( b, key, '' );
		if ( v ) {
			out.push( String( v ) );
		}
	}
	return out;
}

function isLinkedImage( b ) {
	const href = attr( b, 'href', '' );
	const dest = attr( b, 'linkDestination', 'none' );
	return !! href || ( dest && dest !== 'none' );
}

function normalizeLinkText( t ) {
	return String( t || '' )
		.replace( /\s+/g, ' ' )
		.trim()
		.toLowerCase()
		.replace( /[.!?:;,]+$/, '' );
}

/**
 * Extract the visible text of inline anchors from an HTML string.
 * @param {string} html HTML string to scan.
 */
function inlineAnchorTexts( html ) {
	if ( typeof DOMParser === 'undefined' ) {
		return []; // node / no-DOM context (e.g. unit tests) — inline scan skipped
	}
	try {
		const doc = new DOMParser().parseFromString(
			`<div>${ String( html ) }</div>`,
			'text/html'
		);
		return Array.from( doc.querySelectorAll( 'a' ) ).map(
			( a ) => a.textContent || ''
		);
	} catch ( e ) {
		return [];
	}
}

// #1 — Missing image alt text. Non-linked images only; the linked case is the
// more specific #4 so each image fires at most once.
export function checkImageAlt( blocks ) {
	const out = [];
	for ( const b of blocks ) {
		if ( b.name !== 'core/image' && b.name !== 'core/cover' ) {
			continue;
		}
		if ( isLinkedImage( b ) ) {
			continue;
		}
		const alt = String( attr( b, 'alt', '' ) ).trim();
		// Core's own "Mark as decorative" on the Image block sets this, and
		// decorative-image.js gives Cover the same checkbox and the same
		// attribute. It is the author saying the empty alt is deliberate.
		const decorative = attr( b, 'isDecorative', false ) === true;
		if ( ! alt && ! decorative ) {
			out.push( {
				clientId: b.clientId,
				checkId: 1,
				severity: SEVERITY.ERROR,
				title: 'Image is missing alt text',
				description:
					'Add alternative text describing the image, or mark it as decorative.',
			} );
		}
	}
	return out;
}

// #2 — Heading-level skips. Fires on any forward transition that descends more
// than one level (H2 → H4 is a skip; H2 → H3 is fine).
export function checkHeadingSkips( blocks ) {
	const out = [];
	const headings = collectHeadings( blocks );
	let prev = 0;
	for ( const h of headings ) {
		if ( prev && h.level > prev + 1 ) {
			out.push( {
				clientId: h.clientId,
				checkId: 2,
				severity: SEVERITY.WARNING,
				title: `Heading level skips from H${ prev } to H${ h.level }`,
				description: `Don’t skip heading levels. Put an H${
					prev + 1
				} after your H${ prev } so the page outline stays in order.`,
			} );
		}
		prev = h.level;
	}
	return out;
}

// #4 — Empty image-only links. A linked image with no alt has no accessible name.
export function checkEmptyImageLinks( blocks ) {
	const out = [];
	for ( const b of blocks ) {
		if ( b.name === 'core/image' && isLinkedImage( b ) ) {
			const alt = String( attr( b, 'alt', '' ) ).trim();
			if ( ! alt ) {
				out.push( {
					clientId: b.clientId,
					checkId: 4,
					severity: SEVERITY.ERROR,
					title: 'Linked image has no accessible name',
					description:
						'This image is a link but has no alt text, so screen readers can’t say where it leads. Add alt text describing the link’s destination.',
				} );
			}
		}
	}
	return out;
}

// #5 — Non-descriptive link text.
export function checkNonDescriptiveLinks( blocks ) {
	const out = [];
	const flag = ( clientId, text ) =>
		out.push( {
			clientId,
			checkId: 5,
			severity: SEVERITY.WARNING,
			title: `Link text “${ text }” is not descriptive`,
			description: `Link text should make sense on its own. Replace generic text like “${ text }” with something that describes the destination.`,
		} );

	for ( const b of blocks ) {
		if (
			b.name === 'core/button' ||
			b.name === 'awt/button' ||
			b.name === 'awt/link'
		) {
			const hasHref = !! attr( b, 'href', '' ) || !! attr( b, 'url', '' );
			const text = normalizeLinkText( attr( b, 'text', '' ) );
			// core/button needs an href to be a "link"; awt link/button are link-ish either way.
			if (
				( hasHref || b.name !== 'core/button' ) &&
				text &&
				NON_DESCRIPTIVE_LINK_TEXT.includes( text )
			) {
				flag( b.clientId, text );
			}
		}
		for ( const html of richTextHtml( b ) ) {
			for ( const raw of inlineAnchorTexts( html ) ) {
				const text = normalizeLinkText( raw );
				if ( text && NON_DESCRIPTIVE_LINK_TEXT.includes( text ) ) {
					flag( b.clientId, text );
				}
			}
		}
	}
	return out;
}

// #6 — Missing document lang (page-level). `context.documentLang` is the
// effective language the front end emits via language_attributes(), bridged
// from PHP get_bloginfo('language'). Undefined means we couldn't read it, in
// which case the check is skipped rather than firing a false positive. (It is
// deliberately NOT the canvas-iframe lang, which is empty even when the
// published page declares one.)
export function checkDocumentLang( blocks, context = {} ) {
	const lang = context.documentLang;
	if ( lang === undefined || lang === null ) {
		return [];
	}
	if ( ! String( lang ).trim() ) {
		return [
			{
				clientId: null,
				checkId: 6,
				severity: SEVERITY.ERROR,
				pageLevel: true,
				title: 'Page language is not set',
				description:
					'Set the site language (Settings → General → Site Language) so screen readers use the correct pronunciation rules.',
			},
		];
	}
	return [];
}

/* ------------------------------------------------------------------ *
 * Wave B
 * ------------------------------------------------------------------ */

function collectHeadings( blocks ) {
	const hs = [];
	for ( const b of blocks ) {
		// Only author-placed content headings. The page-title H1 (core/post-title)
		// is deliberately excluded so content structure is judged on its own and
		// the illogical-order check (#7) stays reachable rather than being
		// subsumed by an always-present leading H1.
		if ( b.name === 'core/heading' ) {
			hs.push( {
				clientId: b.clientId,
				level: Number( attr( b, 'level', 2 ) ),
			} );
		}
		// awt/stat renders a real <h2>–<h6> on the front end when its `level`
		// attribute is a heading level (default "none" renders a <p>), so the
		// heading-sequence checks must see it the way assistive tech does.
		if ( b.name === 'awt/stat' ) {
			const level = String( attr( b, 'level', 'none' ) );
			if ( /^[2-6]$/.test( level ) ) {
				hs.push( {
					clientId: b.clientId,
					level: Number( level ),
				} );
			}
		}
		// awt/accordion-item and awt/faq-item always wrap their trigger in an
		// <h2>–<h6> (`level`, default "3"; render.php clamps anything else to
		// 3). The item comes before its panel's inner blocks in render order,
		// so a heading inside the panel follows it here too.
		if ( b.name === 'awt/accordion-item' || b.name === 'awt/faq-item' ) {
			const level = String( attr( b, 'level', '3' ) );
			hs.push( {
				clientId: b.clientId,
				level: /^[2-6]$/.test( level ) ? Number( level ) : 3,
			} );
		}
		// Printed only when the text is there: the pricing tile's tier name is
		// an <h3>; the form's title is its Legend heading level (`level`,
		// default "2"; render.php prints h2 for anything else).
		if (
			b.name === 'awt/pricing-tile' &&
			attr( b, 'tierName', 'Essentials' ) !== ''
		) {
			hs.push( { clientId: b.clientId, level: 3 } );
		}
		if ( b.name === 'awt/form' && attr( b, 'legend', '' ) !== '' ) {
			const level = String( attr( b, 'level', '2' ) );
			hs.push( {
				clientId: b.clientId,
				level: /^[2-6]$/.test( level ) ? Number( level ) : 2,
			} );
		}
	}
	return hs;
}

function collectLinks( blocks ) {
	const links = [];
	for ( const b of blocks ) {
		if (
			b.name === 'core/button' ||
			b.name === 'awt/button' ||
			b.name === 'awt/link'
		) {
			const href = String(
				attr( b, 'href', '' ) || attr( b, 'url', '' )
			).trim();
			const text = normalizeLinkText( attr( b, 'text', '' ) );
			if ( href && text ) {
				links.push( { clientId: b.clientId, text, href } );
			}
		}
		if ( typeof DOMParser !== 'undefined' ) {
			for ( const html of richTextHtml( b ) ) {
				try {
					const doc = new DOMParser().parseFromString(
						`<div>${ html }</div>`,
						'text/html'
					);
					doc.querySelectorAll( 'a[href]' ).forEach( ( a ) => {
						const text = normalizeLinkText( a.textContent );
						const href = ( a.getAttribute( 'href' ) || '' ).trim();
						if ( text && href ) {
							links.push( { clientId: b.clientId, text, href } );
						}
					} );
				} catch ( e ) {}
			}
		}
	}
	return links;
}

// #7 — Illogical heading order (Warning). Distinct from #2 (adjacent skip):
// catches a page that starts deeper than H2, or a heading with no higher-level
// heading anywhere before it (an orphan in the outline).
export function checkIllogicalHeadingOrder( blocks ) {
	const out = [];
	const headings = collectHeadings( blocks );
	let prev = 0;
	for ( const h of headings ) {
		// Illogical: a heading more than one level SHALLOWER than the one right
		// before it — e.g. an H4 directly followed by an H2. The intermediate
		// level(s) were never opened, so the outline nesting is broken on the way
		// back up. (A one-level step back, H4→H3 or H3→H2, is fine.)
		if ( prev && prev - h.level > 1 ) {
			out.push( {
				clientId: h.clientId,
				checkId: 7,
				severity: SEVERITY.WARNING,
				title: `Heading skips from H${ prev } to H${ h.level }`,
				description: `An H${ h.level } comes right after a deeper H${ prev }, skipping levels. Move up one heading level at a time, or restructure the section.`,
			} );
		}
		prev = h.level;
	}
	return out;
}

// #10 — Line breaks used instead of paragraphs (Warning). Scans every
// rich-text attribute (paragraphs, hero description, testimonial quote, …).
export function checkLineBreaks( blocks ) {
	const out = [];
	for ( const b of blocks ) {
		// Fire only on CONSECUTIVE line breaks — an empty line forced with <br>
		// to fake spacing. Single <br> between lines of content (e.g. an address
		// or a verse) is a legitimate use and is left alone.
		const hit = richTextHtml( b ).some( ( html ) =>
			/(?:<br\s*\/?>\s*){2,}/i.test( html )
		);
		if ( hit ) {
			out.push( {
				clientId: b.clientId,
				checkId: 10,
				severity: SEVERITY.WARNING,
				title: 'Blank space made with line breaks',
				description:
					'Several line breaks are being used to add blank space. Use spacing settings or separate paragraph blocks instead, so screen readers understand the structure.',
			} );
		}
	}
	return out;
}

// #15 — Alt text derived from the file name (Error).
export function checkAltFromFilename( blocks ) {
	const out = [];
	for ( const b of blocks ) {
		if ( b.name !== 'core/image' && b.name !== 'core/cover' ) {
			continue;
		}
		const alt = String( attr( b, 'alt', '' ) ).trim();
		const url = String( attr( b, 'url', '' ) );
		if ( ! alt || ! url ) {
			continue;
		}
		const base = url.split( /[?#]/ )[ 0 ].split( '/' ).pop() || '';
		const noExt = base.replace( /\.[a-z0-9]{2,5}$/i, '' );
		const altN = alt.toLowerCase().replace( /\s+/g, ' ' ).trim();
		const baseN = base.toLowerCase();
		const noExtN = noExt.toLowerCase();
		const noExtSpaces = noExt.replace( /[-_]+/g, ' ' ).toLowerCase().trim();
		const looksAuto =
			/^(img|dsc|dscn|image|photo|pxl|screenshot|screen[ _-]?shot|capture|untitled)[ _-]?\d*/i.test(
				noExt
			) || /^\d{4,}$/.test( noExt );
		if (
			altN === baseN ||
			altN === noExtN ||
			( looksAuto && altN === noExtSpaces )
		) {
			out.push( {
				clientId: b.clientId,
				checkId: 15,
				severity: SEVERITY.ERROR,
				title: 'Alt text looks like a file name',
				description:
					'The alt text matches the image’s file name, which doesn’t describe the image. Replace it with a description of what the image shows.',
			} );
		}
	}
	return out;
}

// #16 — Identical link text pointing to different destinations (Error).
export function checkIdenticalLinkText( blocks ) {
	const links = collectLinks( blocks );
	const byText = {};
	for ( const l of links ) {
		( byText[ l.text ] = byText[ l.text ] || [] ).push( l );
	}
	const out = [];
	for ( const text of Object.keys( byText ) ) {
		const group = byText[ text ];
		const hrefs = new Set( group.map( ( g ) => g.href ) );
		if ( hrefs.size > 1 ) {
			group.forEach( ( g ) =>
				out.push( {
					clientId: g.clientId,
					checkId: 16,
					severity: SEVERITY.ERROR,
					title: `The same link text “${ text }” goes to different pages`,
					description:
						'Links that share the same visible text should lead to the same place. Make each link’s text describe its specific destination.',
				} )
			);
		}
	}
	return out;
}

/* ------------------------------------------------------------------ *
 * Wave C
 * ------------------------------------------------------------------ */

function isCustomColor( value ) {
	return !! value && ( value[ 0 ] === '#' || /^rgba?\(/i.test( value ) );
}

// Ancestors per block, nearest first: given by the live path, else built from
// the fixture tree.
function ancestorsOf( context ) {
	return context.ancestors || ancestorsFromTree( context.tree || [] );
}

// #11 — Color overrides outside the design-system palette (Warning). Flags a
// custom hex/rgb from the "Custom" picker; palette slugs are fine.
export function checkColorOverrides( blocks ) {
	const out = [];
	for ( const b of blocks ) {
		const style =
			b.attributes && b.attributes.style && b.attributes.style.color;
		if ( ! style ) {
			continue;
		}
		const where = [];
		if ( isCustomColor( style.text ) ) {
			where.push( 'text' );
		}
		if ( isCustomColor( style.background ) ) {
			where.push( 'background' );
		}
		if ( where.length ) {
			out.push( {
				clientId: b.clientId,
				checkId: 11,
				severity: SEVERITY.WARNING,
				title: `Custom ${ where.join(
					' & '
				) } color isn’t in your palette`,
				description:
					'This block uses a custom color instead of one from your palette. Custom colors can hurt contrast and look inconsistent. Use a palette color where you can.',
			} );
		}
	}
	return out;
}

// #12 — Color contrast errors (Error). Fires when a text-bearing block sets its
// own text color and the surface behind it is known: a background set on it or
// on the way up, an AWT Section with its own theme, or (when the theme's colors
// are known) the page. Judged in every color theme a visitor can see the block
// in (`surfaces.js`), so a pair that only fails in dark mode is caught, and the
// message names the mode.
export function checkContrast( blocks, context = {} ) {
	const ancestors = ancestorsOf( context );
	const TEXT_BLOCKS = [
		'core/paragraph',
		'core/heading',
		'core/list',
		'core/list-item',
		'core/quote',
	];
	const out = [];
	for ( const b of blocks ) {
		if ( ! TEXT_BLOCKS.includes( b.name ) || ! hasOwnText( b ) ) {
			continue;
		}
		const views = surfaces( b, ancestors[ b.clientId ], context );
		let worst = null;
		for ( const v of views ) {
			if ( ! v.text || ! v.bg ) {
				continue;
			}
			const r = ratio( v.text, v.bg );
			if ( r && r < 4.5 && ( ! worst || r < worst.r ) ) {
				worst = { r, scope: v.scope };
			}
		}
		if ( worst ) {
			const where = modeSuffix( worst.scope, views.length );
			out.push( {
				clientId: b.clientId,
				checkId: 12,
				severity: SEVERITY.ERROR,
				title: `Text contrast is too low${ where } (${ worst.r.toFixed(
					1
				) }:1)`,
				description: `The contrast between this text and its background is ${ worst.r.toFixed(
					2
				) }:1${ where }. To meet WCAG AA, normal text needs at least 4.5:1 (large text 3:1). Choose colors with more contrast.`,
			} );
		}
	}
	return out;
}

// Fully transparent CSS color values. Gutenberg's Highlight format writes
// background-color: rgba(0, 0, 0, 0) onto <mark> when the author picks ONLY a
// text color (to suppress the browser's default yellow). That's "no background",
// not black — naive parsing reads it as #000 and produces bogus contrast errors.
function isTransparent( value ) {
	const v = String( value ).trim().toLowerCase();
	return (
		v === 'transparent' ||
		/^(?:rgba|hsla)\([^)]*[,\s/]0(?:\.0+)?\s*\)$/.test( v )
	);
}

// Resolve a <mark>'s text/background color from its inline style (rgb/hex) or
// its WordPress palette class (has-{slug}-color / has-{slug}-background-color),
// as the palette color looks in the given theme.
function colorFromMark( el, prop, scope, context ) {
	const inline = prop === 'color' ? el.style.color : el.style.backgroundColor;
	if ( inline && prop === 'background-color' && isTransparent( inline ) ) {
		return null; // see-through — judge against the block's effective background
	}
	if ( inline ) {
		return inline;
	}
	const classAttr = el.getAttribute( 'class' ) || '';
	if ( prop === 'background-color' ) {
		const m = classAttr.match( /has-([a-z0-9-]+)-background-color/ );
		return m ? colorIn( m[ 1 ], scope, context ) : null;
	}
	// Text color: strip background-color classes AND the marker class
	// `has-inline-color` (which would otherwise match as slug "inline" and
	// shadow the real palette class) so the slug match is clean.
	const cleaned = classAttr
		.replace( /has-[a-z0-9-]+-background-color/g, '' )
		.replace( /\bhas-inline-color\b/g, '' );
	const m = cleaned.match( /has-([a-z0-9-]+)-color/ );
	return m ? colorIn( m[ 1 ], scope, context ) : null;
}

// #17 — Highlighted-text (<mark>) contrast (Error). WordPress's Highlight format
// wraps a passage in <mark> with its own text + background color; #12 only looks
// at block-level colors, so a low-contrast highlight slips through. Reads the
// mark's own colors (inline style or palette class), falling back to the block's
// text color and the surface behind it, in every theme the block is seen in.
export function checkMarkContrast( blocks, context = {} ) {
	if ( typeof DOMParser === 'undefined' ) {
		return [];
	}
	const ancestors = ancestorsOf( context );
	const out = [];
	for ( const b of blocks ) {
		const chunks = richTextHtml( b ).filter( ( html ) =>
			/<mark/i.test( html )
		);
		if ( ! chunks.length ) {
			continue;
		}
		const views = surfaces( b, ancestors[ b.clientId ], context );
		const marks = [];
		for ( const html of chunks ) {
			try {
				const doc = new DOMParser().parseFromString(
					`<div>${ html }</div>`,
					'text/html'
				);
				marks.push( ...doc.querySelectorAll( 'mark' ) );
			} catch ( e ) {
				// Unparseable chunk: nothing to judge.
			}
		}
		let worst = null;
		for ( const v of views ) {
			for ( const mark of marks ) {
				const fg =
					colorFromMark( mark, 'color', v.scope, context ) ||
					v.text ||
					'#161616';
				const bg =
					colorFromMark(
						mark,
						'background-color',
						v.scope,
						context
					) || v.bg;
				if ( ! bg ) {
					continue; // nothing to judge the highlight against
				}
				const r = ratio( fg, bg );
				if ( r && r < 4.5 && ( ! worst || r < worst.r ) ) {
					worst = { r, scope: v.scope };
				}
			}
		}
		if ( worst ) {
			const where = modeSuffix( worst.scope, views.length );
			out.push( {
				clientId: b.clientId,
				checkId: 17,
				severity: SEVERITY.ERROR,
				title: `Highlighted text contrast is too low${ where } (${ worst.r.toFixed(
					1
				) }:1)`,
				description: `A highlighted passage (added with the Highlight format) has ${ worst.r.toFixed(
					2
				) }:1 contrast between its text and highlight color${ where }. WCAG AA needs at least 4.5:1 (large text 3:1). Pick a darker or lighter highlight, or change the text color.`,
			} );
		}
	}
	return out;
}

// #13 — Tables without proper header cells (Warning).
export function checkTableHeaders( blocks ) {
	const out = [];
	for ( const b of blocks ) {
		if ( b.name !== 'core/table' ) {
			continue;
		}
		const head = attr( b, 'head', [] );
		const body = attr( b, 'body', [] );
		const hasHeadCells =
			Array.isArray( head ) &&
			head.some( ( r ) => r && r.cells && r.cells.length );
		const hasBody = Array.isArray( body ) && body.length > 0;
		if ( ! hasHeadCells && hasBody ) {
			out.push( {
				clientId: b.clientId,
				checkId: 13,
				severity: SEVERITY.WARNING,
				title: 'Table has no header row',
				description:
					'Add a header row so screen-reader users can tell which column each cell belongs to.',
			} );
		}
	}
	return out;
}

// #14 — Inline SVG with no accessible name (Warning). Image-based SVGs with
// empty alt are covered by #1; this targets inline <svg> in core/html.
export function checkSvgName( blocks ) {
	if ( typeof DOMParser === 'undefined' ) {
		return [];
	}
	const out = [];
	for ( const b of blocks ) {
		if ( b.name !== 'core/html' ) {
			continue;
		}
		const html = String( attr( b, 'content', '' ) );
		if ( ! /<svg/i.test( html ) ) {
			continue;
		}
		try {
			const doc = new DOMParser().parseFromString( html, 'text/html' );
			let flagged = false;
			doc.querySelectorAll( 'svg' ).forEach( ( svg ) => {
				if ( flagged ) {
					return;
				}
				const hidden = svg.getAttribute( 'aria-hidden' ) === 'true';
				const named =
					!! svg.querySelector( 'title' ) ||
					svg.hasAttribute( 'aria-label' ) ||
					svg.hasAttribute( 'aria-labelledby' );
				if ( ! hidden && ! named ) {
					flagged = true;
				}
			} );
			if ( flagged ) {
				out.push( {
					clientId: b.clientId,
					checkId: 14,
					severity: SEVERITY.WARNING,
					title: 'Inline SVG has no accessible name',
					description:
						'Add a <title> element or aria-label to the SVG, or mark it aria-hidden="true" if it’s decorative.',
				} );
			}
		} catch ( e ) {}
	}
	return out;
}

// #18 — An AWT Link with an icon and no text, and no name from the
// Accessibility panel. Its icon is decorative (hidden from screen readers), so
// the link reaches the page with no accessible name and screen readers can only
// say "link" (axe link-name; reported 2026-12-22).
export function checkUnnamedIconLinks( blocks ) {
	const out = [];
	for ( const b of blocks ) {
		if ( b.name !== 'awt/link' || ! attr( b, 'iconName', '' ) ) {
			continue;
		}
		const text = String( attr( b, 'text', '' ) )
			.replace( /<[^>]*>/g, '' )
			.trim();
		const named =
			String( attr( b, 'ariaLabel', '' ) ).trim() ||
			String( attr( b, 'ariaLabelledby', '' ) ).trim();
		if ( ! text && ! named ) {
			out.push( {
				clientId: b.clientId,
				checkId: 18,
				severity: SEVERITY.ERROR,
				title: 'Link has no accessible name',
				description:
					'This link shows only an icon, which screen readers skip, so they can’t say where it leads. Add link text, or set Accessible name (aria-label) in the block’s settings, under Accessibility.',
			} );
		}
	}
	return out;
}

// #19 — Two modals with one ID (Error). A new Modal starts with the same ID as
// any other new one. The page opens the first modal with an ID (modal/view.js),
// so nothing opens the others.
export function checkModalIds( blocks ) {
	const out = [];
	const seen = new Set();
	for ( const b of blocks ) {
		if ( b.name !== 'awt/modal' ) {
			continue;
		}
		const id = String( attr( b, 'id', 'awt-modal' ) );
		// Left empty, the page gives it one of its own.
		if ( ! id ) {
			continue;
		}
		if ( seen.has( id ) ) {
			out.push( {
				clientId: b.clientId,
				checkId: 19,
				severity: SEVERITY.ERROR,
				title: `Another modal has the ID “${ id }”`,
				description:
					'A button for this ID opens the first modal that has it, so nothing opens this one. Give this modal an ID of its own, and enter the same ID in the Modal opener for it.',
			} );
		}
		seen.add( id );
	}
	return out;
}

/* ------------------------------------------------------------------ *
 * Registry
 * ------------------------------------------------------------------ */

export const WAVE_A_CHECKS = [
	checkImageAlt,
	checkHeadingSkips,
	checkEmptyImageLinks,
	checkNonDescriptiveLinks,
	checkDocumentLang,
];

export const WAVE_B_CHECKS = [
	checkIllogicalHeadingOrder,
	checkLineBreaks,
	checkAltFromFilename,
	checkIdenticalLinkText,
];

export const WAVE_C_CHECKS = [
	checkColorOverrides,
	checkContrast,
	checkMarkContrast,
	checkTableHeaders,
	checkSvgName,
	checkUnnamedIconLinks,
	checkModalIds,
];

export const ALL_CHECKS = [
	...WAVE_A_CHECKS,
	...WAVE_B_CHECKS,
	...WAVE_C_CHECKS,
];

/**
 * Run a check set over a block tree, returning all findings. A throwing check
 * is isolated so one bug can't take down the editor. Checks needing hierarchy
 * (e.g. #12's ancestor-background inheritance) read context.tree.
 * @param {Array}  blocks  Block tree (or flat list when context.flat).
 * @param {Object} context Run context ({ flat, tree, … }).
 * @param {Array}  checks  Check set to run.
 */
export function runChecks( blocks, context = {}, checks = ALL_CHECKS ) {
	// `context.flat` means `blocks` is already a complete flat list (the live
	// path passes getClientIdsWithDescendants output, which includes controlled
	// blocks — post content + template parts — that .innerBlocks would miss).
	const flat = context.flat ? blocks : flatten( blocks );
	const ctx = {
		...context,
		tree: context.tree || ( context.flat ? [] : blocks ),
	};
	const findings = [];
	for ( const check of checks ) {
		try {
			findings.push( ...check( flat, ctx ) );
		} catch ( e ) {
			// A linter check must never break the editor.
		}
	}
	return findings;
}
