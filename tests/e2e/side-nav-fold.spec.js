/**
 * A Side nav placed in a page folds into the header menu on a narrow screen,
 * and its labels wrap instead of being cut short.
 *
 * Below Carbon's lg breakpoint (66rem) theme.css hides the side nav, and
 * `side-nav/view.js` moves its links into the header's slide-out menu. It
 * looked for that header only around the side nav, which is right for the
 * Documentation preset (side nav inside the header) but not for a side nav in
 * post or page content, an "On this page" menu: below the breakpoint its
 * links were hidden with nowhere to go (reported 2026-12-19). The same report
 * found long labels cut with an ellipsis in the 16rem rail.
 */

const { test, expect } = require( './fixtures' );

const LONG = 'The largest websites with an overlay, and what each one costs';

const CONTENT = `
<!-- wp:awt/side-nav {"ariaLabel":"On this page"} -->
<!-- wp:awt/side-nav-section {"title":"Sections"} -->
<!-- wp:awt/side-nav-link {"text":"Summary","href":"#summary"} /-->
<!-- wp:awt/side-nav-link {"text":"${ LONG }","href":"#largest"} /-->
<!-- /wp:awt/side-nav-section -->
<!-- wp:awt/side-nav-link {"text":"Method","href":"#method"} /-->
<!-- /wp:awt/side-nav -->
<!-- wp:paragraph --><p id="summary">Body.</p><!-- /wp:paragraph -->
`;

// Where the side nav's <nav> is, and what its links look like.
const where = ( page ) =>
	page.evaluate( ( long ) => {
		const nav = document.querySelector(
			'nav.cds--side-nav__navigation[aria-label="On this page"]'
		);
		const links = [ ...nav.querySelectorAll( 'a.cds--side-nav__link' ) ];
		const text = ( label ) =>
			links
				.find( ( a ) => a.textContent.trim() === label )
				.querySelector( '.cds--side-nav__link-text' );
		const long_ = text( long );
		return {
			inAside: !! nav.parentElement.closest( 'aside.cds--side-nav' ),
			inHeaderMenu: !! nav.closest( '.cds--header .cds--header__nav' ),
			visible: links.every( ( a ) => a.getClientRects().length > 0 ),
			// A label cut short scrolls inside its box; a wrapped one does not.
			longCut: long_.scrollWidth > long_.clientWidth + 1,
			longLines: Math.round(
				long_.getBoundingClientRect().height /
					parseFloat( getComputedStyle( long_ ).lineHeight )
			),
			shortHeight: text( 'Summary' )
				.closest( 'a' )
				.getBoundingClientRect().height,
		};
	}, LONG );

/**
 * Press Tab until a side nav link in the header menu has focus, at most 30
 * times.
 *
 * @param {Object} page  Playwright page.
 * @param {string} label The link's text.
 * @return {Promise<boolean>} Whether focus reached it.
 */
const tabTo = async ( page, label ) => {
	const focused = () =>
		page.evaluate( ( text ) => {
			// eslint-disable-next-line @wordpress/no-global-active-element
			const e = document.activeElement;
			return (
				e?.textContent.trim() === text &&
				!! e.closest( '.awt-side-nav--in-header-menu' )
			);
		}, label );
	for ( let i = 0; i < 30; i++ ) {
		await page.keyboard.press( 'Tab' );
		if ( await focused() ) {
			return true;
		}
	}
	return false;
};

test.describe( 'Side nav in a page', () => {
	// Logged out: the admin bar is first on Tab otherwise.
	test.use( { storageState: { cookies: [], origins: [] } } );

	test( 'docks on a wide screen and folds into the header menu on a narrow one', async ( {
		page,
		requestUtils,
	} ) => {
		await requestUtils.setupRest();
		const created = await requestUtils.createPage( {
			title: 'gate — side nav in a page',
			content: CONTENT,
			status: 'publish',
		} );

		await page.setViewportSize( { width: 1440, height: 900 } );
		await page.goto( `/?page_id=${ created.id }` );
		await page.evaluate( () => document.fonts.ready );

		const wide = await where( page );
		expect( wide ).toMatchObject( {
			inAside: true,
			inHeaderMenu: false,
			visible: true,
			longCut: false,
		} );
		expect( wide.longLines ).toBeGreaterThan( 1 );
		// A one-line link keeps Carbon's 2rem.
		expect( wide.shortHeight ).toBe( 32 );

		// Below 66rem: the links are in the header menu, behind its button.
		await page.setViewportSize( { width: 800, height: 900 } );
		await expect
			.poll( async () => ( await where( page ) ).inHeaderMenu )
			.toBe( true );
		await page.waitForFunction( () =>
			document.documentElement.classList.contains(
				'awt-header-collapsed'
			)
		);
		await page.locator( '.awt-header-nav__trigger' ).focus();
		await page.keyboard.press( 'Enter' );
		await expect
			.poll( () =>
				page.evaluate( () =>
					document
						.querySelector( '.cds--header__nav' )
						.classList.contains( 'awt-nav-open' )
				)
			)
			.toBe( true );
		const narrow = await where( page );
		expect( narrow ).toMatchObject( {
			inAside: false,
			inHeaderMenu: true,
			visible: true,
			longCut: false,
		} );

		// Tab reaches them inside the open menu.
		expect( await tabTo( page, 'Method' ) ).toBe( true );
		await page.keyboard.press( 'Escape' );

		// Back to a wide screen: back in its own panel.
		await page.setViewportSize( { width: 1440, height: 900 } );
		await expect
			.poll( async () => ( await where( page ) ).inAside )
			.toBe( true );
	} );
} );
