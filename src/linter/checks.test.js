/**
 * Unit tests for the §4 accessibility-linter check engine.
 *
 * Run with `npm run test:unit` (wp-scripts test-unit-js → Jest + babel, jsdom
 * env so DOMParser is available for the inline-link / SVG checks).
 *
 * Each test drives the public `runChecks()` with fixture blocks and asserts the
 * presence/absence of a check id — exercising flatten + dispatch + context wiring
 * as well as the individual rules, and pinning the no-false-positive behavior.
 */

import { runChecks } from './checks';

// Fixture block builder. Each block: { name, clientId, attributes, innerBlocks }.
let seq = 0;
const B = ( name, attributes = {}, innerBlocks = [] ) => ( {
	name,
	clientId: `c${ ++seq }`,
	attributes,
	innerBlocks,
} );

// Carbon palette subset the contrast / color-override checks resolve against.
const COLORS = {
	background: '#ffffff',
	'text-primary': '#161616',
	'text-on-color': '#ffffff',
	'support-warning': '#f1c21b',
};

const ctx = ( extra = {} ) => ( {
	documentLang: 'en-US',
	colors: COLORS,
	...extra,
} );
const has = ( findings, id ) => findings.some( ( f ) => f.checkId === id );

describe( '#1 missing image alt', () => {
	test( 'fires on a non-linked image with empty alt', () => {
		const f = runChecks(
			[ B( 'core/image', { url: 'a.jpg', alt: '' } ) ],
			ctx()
		);
		expect( has( f, 1 ) ).toBe( true );
	} );
	test( 'silent when alt is present', () => {
		const f = runChecks(
			[ B( 'core/image', { url: 'a.jpg', alt: 'A red bicycle' } ) ],
			ctx()
		);
		expect( has( f, 1 ) ).toBe( false );
	} );
	// `isDecorative` is core's own attribute, set by the Image block's "Mark
	// as decorative" checkbox. The name is pinned here because the check read
	// a different one for months: nothing set it, so ticking the box left the
	// error standing and the advice could not be followed.
	test( 'silent when the author marked the image decorative', () => {
		const f = runChecks(
			[
				B( 'core/image', {
					url: 'a.jpg',
					alt: '',
					isDecorative: true,
				} ),
			],
			ctx()
		);
		expect( has( f, 1 ) ).toBe( false );
	} );
	test( 'the same for a cover', () => {
		const f = runChecks(
			[
				B( 'core/cover', {
					url: 'a.jpg',
					alt: '',
					isDecorative: true,
				} ),
			],
			ctx()
		);
		expect( has( f, 1 ) ).toBe( false );
	} );
	test( 'decorative does not excuse a linked image', () => {
		const f = runChecks(
			[
				B( 'core/image', {
					url: 'a.jpg',
					alt: '',
					isDecorative: true,
					linkDestination: 'custom',
					href: 'https://x',
				} ),
			],
			ctx()
		);
		expect( has( f, 4 ) ).toBe( true );
	} );
	test( 'a linked image is #4, not #1', () => {
		const f = runChecks(
			[
				B( 'core/image', {
					url: 'a.jpg',
					alt: '',
					linkDestination: 'custom',
					href: 'https://x',
				} ),
			],
			ctx()
		);
		expect( has( f, 1 ) ).toBe( false );
		expect( has( f, 4 ) ).toBe( true );
	} );
} );

describe( '#2 heading-level skips (Warning)', () => {
	test( 'fires H2 → H4', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 2 } ),
				B( 'core/heading', { level: 4 } ),
			],
			ctx()
		);
		expect( has( f, 2 ) ).toBe( true );
		expect( f.find( ( x ) => x.checkId === 2 ).severity ).toBe( 'warning' );
	} );
	test( 'silent H2 → H3', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 2 } ),
				B( 'core/heading', { level: 3 } ),
			],
			ctx()
		);
		expect( has( f, 2 ) ).toBe( false );
	} );
	test( 'ignores the page-title H1', () => {
		const f = runChecks(
			[ B( 'core/post-title' ), B( 'core/heading', { level: 2 } ) ],
			ctx()
		);
		// H1(title) excluded → sequence is just H2 → no skip
		expect( has( f, 2 ) ).toBe( false );
	} );
	test( 'fires on an awt/stat set to a heading level (H2 → stat H4)', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 2 } ),
				B( 'awt/stat', { heading: 'faster delivery', level: '4' } ),
			],
			ctx()
		);
		expect( has( f, 2 ) ).toBe( true );
	} );
	test( 'silent on a default (non-heading) awt/stat after an H2', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 2 } ),
				B( 'awt/stat', { heading: 'faster delivery' } ),
				B( 'core/heading', { level: 3 } ),
			],
			ctx()
		);
		expect( has( f, 2 ) ).toBe( false );
	} );
	test( 'an awt/stat heading participates in the sequence (stat H3 → H4 ok)', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 2 } ),
				B( 'awt/stat', { heading: 'faster delivery', level: '3' } ),
				B( 'core/heading', { level: 4 } ),
			],
			ctx()
		);
		expect( has( f, 2 ) ).toBe( false );
	} );
	test( 'an H4 inside an FAQ item follows the item’s own H3', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 2 } ),
				B( 'awt/accordion', {}, [
					B( 'awt/faq-item', { question: 'Companion 1.2.0' }, [
						B( 'core/heading', { level: 4 } ),
					] ),
				] ),
			],
			ctx()
		);
		expect( has( f, 2 ) ).toBe( false );
	} );
	test( 'an H4 inside an accordion item follows the item’s own H3', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 2 } ),
				B( 'awt/accordion', {}, [
					B( 'awt/accordion-item', { title: 'Section' }, [
						B( 'core/heading', { level: 4 } ),
					] ),
				] ),
			],
			ctx()
		);
		expect( has( f, 2 ) ).toBe( false );
	} );
	test( 'fires on an FAQ item set to H4 right after an H2', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 2 } ),
				B( 'awt/faq-item', { question: 'Is it free?', level: '4' } ),
			],
			ctx()
		);
		expect( has( f, 2 ) ).toBe( true );
	} );
	test( 'fires on a pricing tile’s H3 tier name right after an H1', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 1 } ),
				B( 'awt/pricing-tile', { tierName: 'Pro' } ),
			],
			ctx()
		);
		expect( has( f, 2 ) ).toBe( true );
	} );
	test( 'silent on a pricing tile with no tier name', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 1 } ),
				B( 'awt/pricing-tile', { tierName: '' } ),
			],
			ctx()
		);
		expect( has( f, 2 ) ).toBe( false );
	} );
	test( 'a form title is an H2 in the sequence, a form without one is not', () => {
		const titled = runChecks(
			[
				B( 'awt/form', { legend: 'Contact us' } ),
				B( 'core/heading', { level: 4 } ),
			],
			ctx()
		);
		expect( has( titled, 2 ) ).toBe( true );
		const untitled = runChecks(
			[
				B( 'core/heading', { level: 3 } ),
				B( 'awt/form', {} ),
				B( 'core/heading', { level: 4 } ),
			],
			ctx()
		);
		expect( has( untitled, 2 ) ).toBe( false );
	} );
	test( 'a form title takes its Legend heading level', () => {
		const underSection = runChecks(
			[
				B( 'core/heading', { level: 2 } ),
				B( 'awt/form', { legend: 'Contact us', level: '3' } ),
				B( 'core/heading', { level: 4 } ),
			],
			ctx()
		);
		expect( has( underSection, 2 ) ).toBe( false );
		const skipped = runChecks(
			[
				B( 'core/heading', { level: 2 } ),
				B( 'awt/form', { legend: 'Contact us', level: '5' } ),
			],
			ctx()
		);
		expect( has( skipped, 2 ) ).toBe( true );
	} );
} );

describe( '#5 non-descriptive link text (Warning)', () => {
	test( 'fires on a "Read more" button', () => {
		const f = runChecks(
			[ B( 'awt/button', { text: 'Read more', href: 'https://x' } ) ],
			ctx()
		);
		expect( has( f, 5 ) ).toBe( true );
	} );
	test( 'silent on descriptive text', () => {
		const f = runChecks(
			[
				B( 'awt/button', {
					text: 'Download the 2026 report',
					href: 'https://x',
				} ),
			],
			ctx()
		);
		expect( has( f, 5 ) ).toBe( false );
	} );
	test( 'fires on an inline "click here" anchor in a paragraph', () => {
		const f = runChecks(
			[
				B( 'core/paragraph', {
					content: 'See <a href="https://x">click here</a> for more',
				} ),
			],
			ctx()
		);
		expect( has( f, 5 ) ).toBe( true );
	} );
	test( 'fires on an inline "learn more" anchor in a hero description', () => {
		const f = runChecks(
			[
				B( 'awt/hero', {
					description: 'Intro. <a href="https://x">Learn more</a>.',
				} ),
			],
			ctx()
		);
		expect( has( f, 5 ) ).toBe( true );
	} );
} );

describe( '#6 document language', () => {
	test( 'fires when the effective lang is empty', () => {
		const f = runChecks(
			[ B( 'core/paragraph', { content: 'hi' } ) ],
			ctx( { documentLang: '' } )
		);
		expect( has( f, 6 ) ).toBe( true );
	} );
	test( 'silent when a lang is set', () => {
		const f = runChecks(
			[ B( 'core/paragraph', { content: 'hi' } ) ],
			ctx( { documentLang: 'en-US' } )
		);
		expect( has( f, 6 ) ).toBe( false );
	} );
	test( 'skipped when lang is unknown (undefined)', () => {
		const f = runChecks(
			[ B( 'core/paragraph', { content: 'hi' } ) ],
			ctx( { documentLang: undefined } )
		);
		expect( has( f, 6 ) ).toBe( false );
	} );
} );

describe( '#7 illogical heading order (Warning)', () => {
	test( 'fires when a heading jumps >1 level shallower (H4 → H2)', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 4 } ),
				B( 'core/heading', { level: 2 } ),
			],
			ctx()
		);
		expect( has( f, 7 ) ).toBe( true );
	} );
	test( 'silent on a one-level step back (H4 → H3)', () => {
		const f = runChecks(
			[
				B( 'core/heading', { level: 4 } ),
				B( 'core/heading', { level: 3 } ),
			],
			ctx()
		);
		expect( has( f, 7 ) ).toBe( false );
	} );
} );

describe( '#10 empty line via consecutive <br>', () => {
	test( 'fires on consecutive <br>', () => {
		const f = runChecks(
			[ B( 'core/paragraph', { content: 'one<br><br>two' } ) ],
			ctx()
		);
		expect( has( f, 10 ) ).toBe( true );
	} );
	test( 'silent on a single <br> between lines', () => {
		const f = runChecks(
			[ B( 'core/paragraph', { content: 'line one<br>line two' } ) ],
			ctx()
		);
		expect( has( f, 10 ) ).toBe( false );
	} );
	test( 'fires inside an AWT rich-text attribute (hero description)', () => {
		const f = runChecks(
			[ B( 'awt/hero', { description: 'one<br><br>two' } ) ],
			ctx()
		);
		expect( has( f, 10 ) ).toBe( true );
	} );
	test( 'fires inside a testimonial quote (self-closing <br />)', () => {
		const f = runChecks(
			[ B( 'awt/testimonial', { quote: 'a<br /><br />b' } ) ],
			ctx()
		);
		expect( has( f, 10 ) ).toBe( true );
	} );
	test( 'silent on a hero description with a single <br>', () => {
		const f = runChecks(
			[ B( 'awt/hero', { description: 'line one<br>line two' } ) ],
			ctx()
		);
		expect( has( f, 10 ) ).toBe( false );
	} );
} );

describe( '#11 color override outside the palette (Warning)', () => {
	test( 'fires on a custom hex text color', () => {
		const f = runChecks(
			[
				B( 'core/paragraph', {
					style: { color: { text: '#777777' } },
				} ),
			],
			ctx()
		);
		expect( has( f, 11 ) ).toBe( true );
	} );
	test( 'silent on a palette slug', () => {
		const f = runChecks(
			[ B( 'core/paragraph', { textColor: 'text-primary' } ) ],
			ctx()
		);
		expect( has( f, 11 ) ).toBe( false );
	} );
} );

describe( '#12 color contrast (Error)', () => {
	test( 'fires for white text on a yellow palette background (inherited from ancestor)', () => {
		const tree = [
			B( 'awt/section', { backgroundColor: 'support-warning' }, [
				B( 'core/paragraph', {
					textColor: 'text-on-color',
					content: 'hi',
				} ),
			] ),
		];
		const f = runChecks( tree, ctx() );
		expect( has( f, 12 ) ).toBe( true );
		expect( f.find( ( x ) => x.checkId === 12 ).severity ).toBe( 'error' );
	} );
	test( 'silent for dark text on white', () => {
		const tree = [
			B( 'core/paragraph', {
				textColor: 'text-primary',
				backgroundColor: 'background',
				content: 'hi',
			} ),
		];
		expect( has( runChecks( tree, ctx() ), 12 ) ).toBe( false );
	} );
} );

describe( '#12 and #17 in light and dark', () => {
	// What the canvas reports for Carbon White and g100 (scope-colors.js).
	const SCOPE_COLORS = {
		palette: {
			white: { 'text-secondary': '#525252', 'layer-01': '#f4f4f4' },
			g100: { 'text-secondary': '#c6c6c6', 'layer-01': '#262626' },
		},
		tokens: {
			white: {
				background: '#ffffff',
				'text-primary': '#161616',
				'layer-01': '#f4f4f4',
			},
			g100: {
				background: '#161616',
				'text-primary': '#f4f4f4',
				'layer-01': '#262626',
			},
		},
	};
	const BOTH = { light: 'white', dark: 'g100', visitor: [ 'white', 'g100' ] };
	const LIGHT_ONLY = { light: 'white', dark: 'g100', visitor: [ 'white' ] };
	const themed = ( schemes = BOTH ) =>
		ctx( {
			colors: { ...COLORS, 'text-secondary': '#525252' },
			scopeColors: SCOPE_COLORS,
			schemes,
		} );
	const finding = ( f, id ) => f.find( ( x ) => x.checkId === id );

	test( 'a palette color on a custom white background fails only in dark mode', () => {
		// #c6c6c6 on #fff is 1.71:1; #525252 on #fff is 7.81:1.
		const f = runChecks(
			[
				B( 'core/paragraph', {
					textColor: 'text-secondary',
					style: { color: { background: '#ffffff' } },
					content: 'hi',
				} ),
			],
			themed()
		);
		expect( finding( f, 12 ).title ).toBe(
			'Text contrast is too low in dark mode (1.7:1)'
		);
	} );
	test( 'a palette color in a dark section is judged at its dark value', () => {
		// Light value on #161616 would be 2.32:1; the dark one is 10.59:1.
		const tree = [
			B( 'awt/section', { themeScope: 'g100' }, [
				B( 'core/paragraph', {
					textColor: 'text-secondary',
					content: 'hi',
				} ),
			] ),
		];
		expect( has( runChecks( tree, themed() ), 12 ) ).toBe( false );
	} );
	test( 'a custom color in a dark section fails against the section', () => {
		const tree = [
			B( 'awt/section', { themeScope: 'g100' }, [
				B( 'core/paragraph', {
					style: { color: { text: '#525252' } },
					content: 'hi',
				} ),
			] ),
		];
		// One theme only, so the title names no mode.
		expect( finding( runChecks( tree, themed() ), 12 ).title ).toBe(
			'Text contrast is too low (2.3:1)'
		);
	} );
	test( 'a custom color on the page fails where the site shows dark mode', () => {
		const block = () =>
			B( 'core/paragraph', {
				style: { color: { text: '#333333' } },
				content: 'hi',
			} );
		expect(
			finding( runChecks( [ block() ], themed() ), 12 ).title
		).toMatch( /in dark mode/ );
		expect(
			has( runChecks( [ block() ], themed( LIGHT_ONLY ) ), 12 )
		).toBe( false );
	} );
	test( 'text in a template part with no background set is not judged', () => {
		const tree = [
			B( 'core/template-part', { slug: 'footer' }, [
				B( 'core/paragraph', {
					style: { color: { text: '#333333' } },
					content: 'hi',
				} ),
			] ),
		];
		expect( has( runChecks( tree, themed() ), 12 ) ).toBe( false );
	} );
	test( 'without theme colors, a block is judged once at the palette values', () => {
		const f = runChecks(
			[
				B( 'core/paragraph', {
					textColor: 'text-secondary',
					style: { color: { background: '#ffffff' } },
					content: 'hi',
				} ),
			],
			ctx( { colors: { ...COLORS, 'text-secondary': '#525252' } } )
		);
		expect( has( f, 12 ) ).toBe( false );
	} );
	test( 'a palette highlight follows the theme; a custom one is judged in each', () => {
		const palette = runChecks(
			[
				B( 'core/paragraph', {
					content:
						'a <mark style="background-color:rgba(0, 0, 0, 0)" class="has-inline-color has-text-secondary-color">hi</mark> b',
				} ),
			],
			themed()
		);
		expect( has( palette, 17 ) ).toBe( false );
		const custom = runChecks(
			[
				B( 'core/paragraph', {
					content:
						'a <mark style="background-color:rgba(0, 0, 0, 0);color:#525252" class="has-inline-color">hi</mark> b',
				} ),
			],
			themed()
		);
		expect( finding( custom, 17 ).title ).toBe(
			'Highlighted text contrast is too low in dark mode (2.3:1)'
		);
	} );
} );

describe( '#13 table without header cells (Warning)', () => {
	test( 'fires when there is a body but no head cells', () => {
		const f = runChecks(
			[
				B( 'core/table', {
					head: [],
					body: [ { cells: [ { content: 'a' } ] } ],
				} ),
			],
			ctx()
		);
		expect( has( f, 13 ) ).toBe( true );
	} );
	test( 'silent when head cells exist', () => {
		const f = runChecks(
			[
				B( 'core/table', {
					head: [ { cells: [ { content: 'H' } ] } ],
					body: [ { cells: [ { content: 'a' } ] } ],
				} ),
			],
			ctx()
		);
		expect( has( f, 13 ) ).toBe( false );
	} );
} );

describe( '#14 inline SVG with no accessible name (Warning)', () => {
	test( 'fires on a bare <svg> in core/html', () => {
		const f = runChecks(
			[
				B( 'core/html', {
					content:
						'<svg viewBox="0 0 4 4"><path d="M0 0h4v4H0z"/></svg>',
				} ),
			],
			ctx()
		);
		expect( has( f, 14 ) ).toBe( true );
	} );
	test( 'silent when aria-label is present', () => {
		const f = runChecks(
			[
				B( 'core/html', {
					content:
						'<svg aria-label="Logo"><path d="M0 0h4v4z"/></svg>',
				} ),
			],
			ctx()
		);
		expect( has( f, 14 ) ).toBe( false );
	} );
	test( 'silent when aria-hidden', () => {
		const f = runChecks(
			[
				B( 'core/html', {
					content:
						'<svg aria-hidden="true"><path d="M0 0h4v4z"/></svg>',
				} ),
			],
			ctx()
		);
		expect( has( f, 14 ) ).toBe( false );
	} );
} );

describe( '#15 alt text derived from file name (Error)', () => {
	test( 'fires when alt echoes the filename', () => {
		const f = runChecks(
			[
				B( 'core/image', {
					url: 'https://x/uploads/IMG_4032.jpg',
					alt: 'IMG_4032.jpg',
				} ),
			],
			ctx()
		);
		expect( has( f, 15 ) ).toBe( true );
	} );
	test( 'silent on a real description', () => {
		const f = runChecks(
			[
				B( 'core/image', {
					url: 'https://x/uploads/IMG_4032.jpg',
					alt: 'Team outside the office',
				} ),
			],
			ctx()
		);
		expect( has( f, 15 ) ).toBe( false );
	} );
} );

describe( '#16 identical link text → different destinations (Error)', () => {
	test( 'fires for two same-text links to different URLs', () => {
		const f = runChecks(
			[
				B( 'awt/button', {
					text: 'Our report',
					href: 'https://x/2024.pdf',
				} ),
				B( 'awt/button', {
					text: 'Our report',
					href: 'https://x/2025.pdf',
				} ),
			],
			ctx()
		);
		expect( has( f, 16 ) ).toBe( true );
	} );
	test( 'silent when same text goes to the same URL', () => {
		const f = runChecks(
			[
				B( 'awt/button', { text: 'Home', href: 'https://x/' } ),
				B( 'awt/button', { text: 'Home', href: 'https://x/' } ),
			],
			ctx()
		);
		expect( has( f, 16 ) ).toBe( false );
	} );
} );

describe( '#17 highlighted text (<mark>) contrast (Error)', () => {
	test( 'fires on a low-contrast highlight (inline style)', () => {
		const f = runChecks(
			[
				B( 'core/paragraph', {
					content:
						'a <mark style="background-color:#161616;color:#393939">hi</mark> b',
				} ),
			],
			ctx()
		);
		expect( has( f, 17 ) ).toBe( true );
		expect( f.find( ( x ) => x.checkId === 17 ).severity ).toBe( 'error' );
	} );
	test( 'silent on a high-contrast highlight', () => {
		const f = runChecks(
			[
				B( 'core/paragraph', {
					content:
						'a <mark style="background-color:#161616;color:#ffffff">hi</mark> b',
				} ),
			],
			ctx()
		);
		expect( has( f, 17 ) ).toBe( false );
	} );
	test( 'resolves palette classes against the colors map', () => {
		const f = runChecks(
			[
				B( 'core/paragraph', {
					content:
						'a <mark class="has-support-warning-background-color has-support-warning-color">hi</mark> b',
				} ),
			],
			ctx()
		);
		// support-warning on support-warning = 1:1 → fails
		expect( has( f, 17 ) ).toBe( true );
	} );
	test( 'silent when there is no <mark>', () => {
		const f = runChecks(
			[ B( 'core/paragraph', { content: 'plain text' } ) ],
			ctx()
		);
		expect( has( f, 17 ) ).toBe( false );
	} );
	test( 'fires on a low-contrast highlight inside a hero description', () => {
		const f = runChecks(
			[
				B( 'awt/hero', {
					description:
						'a <mark style="background-color:#161616;color:#393939">hi</mark> b',
				} ),
			],
			ctx()
		);
		expect( has( f, 17 ) ).toBe( true );
	} );
	test( 'a transparent inline background is not treated as black (text-color-only highlight)', () => {
		// Gutenberg writes background-color:rgba(0,0,0,0) for color-only
		// highlights; high-contrast text on the block's white background passes.
		const f = runChecks(
			[
				B( 'core/paragraph', {
					backgroundColor: 'background',
					content:
						'a <mark style="background-color:rgba(0, 0, 0, 0)" class="has-inline-color has-text-primary-color">hi</mark> b',
				} ),
			],
			ctx()
		);
		expect( has( f, 17 ) ).toBe( false );
	} );
	test( 'transparent highlight still fails against a clashing block background', () => {
		// support-warning yellow text, transparent highlight, white block bg → low contrast.
		const f = runChecks(
			[
				B( 'core/paragraph', {
					backgroundColor: 'background',
					content:
						'a <mark style="background-color:rgba(0, 0, 0, 0)" class="has-inline-color has-support-warning-color">hi</mark> b',
				} ),
			],
			ctx()
		);
		expect( has( f, 17 ) ).toBe( true );
	} );
} );

describe( 'clean content', () => {
	test( 'a well-formed page produces no findings', () => {
		const tree = [
			B( 'core/heading', { level: 2, content: 'Section' } ),
			B( 'core/heading', { level: 3, content: 'Sub' } ),
			B( 'core/image', {
				url: 'a.jpg',
				alt: 'A meaningful description',
			} ),
			B( 'core/paragraph', {
				content:
					'Read our <a href="https://x">2026 sustainability report</a>.',
			} ),
			B( 'awt/button', { text: 'Get started', href: 'https://x' } ),
		];
		expect( runChecks( tree, ctx() ) ).toHaveLength( 0 );
	} );
} );

describe( '#18 icon-only Link with no accessible name (Error)', () => {
	test( 'fires on a Link with an icon and no text', () => {
		const f = runChecks(
			[ B( 'awt/link', { text: '', iconName: 'download', href: '/f' } ) ],
			ctx()
		);
		expect( has( f, 18 ) ).toBe( true );
	} );
	test( 'silent when the Link has text', () => {
		const f = runChecks(
			[
				B( 'awt/link', {
					text: 'Download',
					iconName: 'download',
					href: '/f',
				} ),
			],
			ctx()
		);
		expect( has( f, 18 ) ).toBe( false );
	} );
	test( 'silent when the Accessibility panel names it', () => {
		const f = runChecks(
			[
				B( 'awt/link', {
					text: '',
					iconName: 'download',
					ariaLabel: 'Download the report',
				} ),
			],
			ctx()
		);
		expect( has( f, 18 ) ).toBe( false );
	} );
	test( 'silent with no icon (the block renders nothing)', () => {
		const f = runChecks( [ B( 'awt/link', { text: '' } ) ], ctx() );
		expect( has( f, 18 ) ).toBe( false );
	} );
} );

describe( '#19 two modals with one ID (Error)', () => {
	const found = ( ...modals ) =>
		runChecks( modals, ctx() ).filter( ( f ) => f.checkId === 19 );
	test( 'fires on the second of two new modals, not the first', () => {
		const first = B( 'awt/modal', { heading: 'One' } );
		const second = B( 'awt/modal', { heading: 'Two', id: 'awt-modal' } );
		const f = found( first, second );
		expect( f ).toHaveLength( 1 );
		expect( f[ 0 ].clientId ).toBe( second.clientId );
	} );
	test( 'finds one inside another block', () => {
		expect(
			found(
				B( 'awt/modal', { id: 'demo' } ),
				B( 'core/group', {}, [ B( 'awt/modal', { id: 'demo' } ) ] )
			)
		).toHaveLength( 1 );
	} );
	test( 'silent when the IDs differ, or are left empty', () => {
		expect(
			found(
				B( 'awt/modal', { id: 'demo' } ),
				B( 'awt/modal', { id: 'trial' } ),
				B( 'awt/modal', { id: '' } ),
				B( 'awt/modal', { id: '' } )
			)
		).toHaveLength( 0 );
	} );
} );
