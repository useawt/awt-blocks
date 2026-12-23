/**
 * A code snippet is a tab stop only while its code scrolls.
 *
 * Every single- and multi-line snippet was a tab stop with no role or name,
 * even when its code fit and there was nothing to scroll (reported by the
 * outside accessibility review, 2026-10-15). Now the box is a stop, a region
 * named "Code snippet" or the author's name, only while it overflows, and it
 * follows the width: a snippet that fits at 1280px scrolls at 320px. Names
 * are read from Chrome over CDP.
 *
 * Snippets that share the default name are numbered in page order, scrolling
 * or not, so no two regions have one name (axe `landmark-unique`) and a name
 * stays the same when the width changes. The only one on a page is not
 * numbered.
 */

const AxeBuilder = require( '@axe-core/playwright' ).default;
const { test, expect } = require( './fixtures' );

const LONG = 'x'.repeat( 300 );
// Fits at 1280px, scrolls at 320px.
const CLONE = 'git clone https://github.com/useawt/awt-blocks.git';
const CONTENT = `
<!-- wp:paragraph --><p><a href="#before">A link before</a></p><!-- /wp:paragraph -->
<!-- wp:awt/code-snippet {"code":"${ CLONE }","variant":"single","anchor":"short-single"} /-->
<!-- wp:awt/code-snippet {"code":"${ CLONE }\\nnpm run build","variant":"multi","anchor":"short-multi"} /-->
<!-- wp:awt/code-snippet {"code":"${ LONG }","variant":"single","anchor":"long-single"} /-->
<!-- wp:awt/code-snippet {"code":"${ CLONE }","variant":"single","anchor":"named","ariaLabel":"Install command"} /-->
`;

// For each snippet: whether its box is a tab stop, and Chrome's role and name.
async function boxes( page, cdp, ids ) {
	const { root } = await cdp.send( 'DOM.getDocument', { depth: -1 } );
	const out = {};
	for ( const id of ids ) {
		const selector = `#${ id } .cds--snippet-container${
			id === 'short-multi' ? ' pre' : ''
		}`;
		const { nodeId } = await cdp.send( 'DOM.querySelector', {
			nodeId: root.nodeId,
			selector,
		} );
		const { nodes } = await cdp.send( 'Accessibility.getPartialAXTree', {
			nodeId,
			fetchRelatives: false,
		} );
		const stop = await page
			.locator( selector )
			.evaluate( ( el ) => el.getAttribute( 'tabindex' ) === '0' );
		const role = nodes[ 0 ].role?.value;
		out[ id ] = `${ stop ? 'stop' : 'no stop' }, ${
			role === 'region'
				? `region "${ nodes[ 0 ].name?.value }"`
				: 'not a region'
		}`;
	}
	return out;
}

test( 'snippets are tab stops only while they scroll', async ( {
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate — code snippet tab stop',
		content: CONTENT,
		status: 'publish',
	} );
	await page.setViewportSize( { width: 1280, height: 900 } );
	await page.goto( `/?page_id=${ created.id }` );
	const cdp = await page.context().newCDPSession( page );
	const ids = [ 'short-single', 'short-multi', 'long-single', 'named' ];

	await expect( page.locator( '#long-single [tabindex="0"]' ) ).toHaveCount(
		1
	);
	await expect
		.poll( () => boxes( page, cdp, ids ) )
		.toEqual( {
			'short-single': 'no stop, not a region',
			'short-multi': 'no stop, not a region',
			'long-single': 'stop, region "Code snippet 3"',
			named: 'no stop, region "Install command"',
		} );

	// From the link before, Tab goes straight to the first Copy button.
	await page.getByRole( 'link', { name: 'A link before' } ).focus();
	await page.keyboard.press( 'Tab' );
	await expect(
		page.locator( '#short-single .cds--snippet-button' )
	).toBeFocused();

	// At 320px the clone command no longer fits: every box scrolls and is a
	// stop.
	await page.setViewportSize( { width: 320, height: 900 } );
	await expect
		.poll( () => boxes( page, cdp, ids ) )
		.toEqual( {
			'short-single': 'stop, region "Code snippet 1"',
			'short-multi': 'stop, region "Code snippet 2"',
			'long-single': 'stop, region "Code snippet 3"',
			named: 'stop, region "Install command"',
		} );
	const { violations } = await new AxeBuilder( { page } )
		.withRules( [ 'landmark-unique' ] )
		.include( 'main' )
		.analyze();
	expect( violations ).toEqual( [] );
} );

test( 'the only snippet with the default name is not numbered', async ( {
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate — one code snippet',
		content: `
<!-- wp:awt/code-snippet {"code":"${ LONG }","variant":"single","anchor":"named","ariaLabel":"Install command"} /-->
<!-- wp:awt/code-snippet {"code":"npm test","variant":"inline"} /-->
<!-- wp:awt/code-snippet {"code":"${ LONG }","variant":"multi","anchor":"short-multi"} /-->
`,
		status: 'publish',
	} );
	await page.goto( `/?page_id=${ created.id }` );
	const cdp = await page.context().newCDPSession( page );
	await expect
		.poll( () => boxes( page, cdp, [ 'named', 'short-multi' ] ) )
		.toEqual( {
			named: 'stop, region "Install command"',
			'short-multi': 'stop, region "Code snippet"',
		} );
} );

test( 'code reads left to right on a right-to-left page', async ( {
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate — code snippet, right to left',
		content: `
<!-- wp:awt/code-snippet {"code":"$total = 2; ${ LONG }","variant":"single","anchor":"single"} /-->
<!-- wp:awt/code-snippet {"code":"$total = 2; ${ LONG }","variant":"multi","anchor":"multi"} /-->
<!-- wp:awt/code-snippet {"code":"$total = 2;","variant":"inline","anchor":"inline"} /-->
`,
		status: 'publish',
	} );
	const url = `/?page_id=${ created.id }`;
	await page.route( `**${ url }`, async ( route ) => {
		const response = await route.fetch();
		await route.fulfill( {
			response,
			body: ( await response.text() ).replace(
				'<html ',
				'<html dir="rtl" '
			),
		} );
	} );
	await page.goto( url );
	expect(
		await page
			.locator( 'main' )
			.evaluate( ( el ) => window.getComputedStyle( el ).direction )
	).toBe( 'rtl' );

	for ( const id of [ 'single', 'multi', 'inline' ] ) {
		const at = await page.locator( `#${ id }` ).evaluate( ( root ) => {
			const text = root.querySelector( 'code' ).firstChild;
			const left = ( index ) => {
				const range = document.createRange();
				range.setStart( text, index );
				range.setEnd( text, index + 1 );
				return range.getBoundingClientRect().left;
			};
			const box = root.querySelector( '.cds--snippet-container' );
			return {
				// "$" is drawn first, ";" last.
				inOrder: left( 0 ) < left( 1 ) && left( 9 ) < left( 10 ),
				// The start of the line is in view.
				startInView:
					left( 0 ) >= ( box || root ).getBoundingClientRect().left,
				// Carbon's fade is at the end of the code, on the right.
				fade: box
					? window
							.getComputedStyle( box )
							.maskImage.startsWith( 'linear-gradient(to right' )
					: null,
			};
		} );
		expect( at, id ).toEqual( {
			inOrder: true,
			startInView: true,
			fade: id === 'inline' ? null : true,
		} );
	}
} );
