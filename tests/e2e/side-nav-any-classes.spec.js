/**
 * The side nav folds into the header menu whichever design system names its
 * parts and whichever width its header menu button appears at.
 *
 * side-nav/view.js used to find its `<nav>` by Carbon's class name
 * (`.cds--side-nav__navigation`) and fold below a fixed `65.98rem`, Carbon's
 * `lg`. It now takes the `<aside>`'s own `<nav>` child, and the width from the
 * `--awt-side-nav-fold` CSS custom property on the `<aside>`, and the header
 * menu by WordPress's block class rather than Carbon's `awt-header-nav`. Here
 * the page's HTML is changed before the browser reads it: without the nav's
 * class, without the header menu's Carbon class, and with a narrower fold
 * width, as another design system would set.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `
<!-- wp:awt/side-nav {"ariaLabel":"On this page"} -->
<!-- wp:awt/side-nav-link {"text":"Summary","href":"#summary"} /-->
<!-- wp:awt/side-nav-link {"text":"Method","href":"#method"} /-->
<!-- /wp:awt/side-nav -->
<!-- wp:paragraph --><p id="summary">Body.</p><!-- /wp:paragraph -->
`;

// Whether the side nav's <nav> sits in its own <aside> or in the header menu.
const where = ( page ) =>
	page.evaluate( () => {
		const nav = document.querySelector( 'nav[aria-label="On this page"]' );
		return {
			inAside: nav.parentElement.matches( 'aside.wp-block-awt-side-nav' ),
			inHeaderMenu: !! nav.closest( '.wp-block-awt-header-nav > nav' ),
		};
	} );

/**
 * Open the page, with its HTML changed by `edit` on the way in.
 *
 * @param {Object}   page Playwright page.
 * @param {number}   id   Page ID.
 * @param {Function} edit Takes the HTML, returns the changed HTML.
 */
const openEdited = async ( page, id, edit ) => {
	await page.route(
		( url ) => url.searchParams.get( 'page_id' ) === String( id ),
		async ( route ) => {
			const response = await route.fetch();
			const before = await response.text();
			const after = edit( before );
			expect( after ).not.toBe( before );
			await route.fulfill( { response, body: after } );
		}
	);
	await page.goto( `/?page_id=${ id }` );
};

test.describe( 'Side nav under any design system', () => {
	test.use( { storageState: { cookies: [], origins: [] } } );

	let id;
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.setupRest();
		id = (
			await requestUtils.createPage( {
				title: 'gate: side nav any classes',
				content: CONTENT,
				status: 'publish',
			} )
		).id;
	} );

	test( 'folds with no class on its nav', async ( { page } ) => {
		await page.setViewportSize( { width: 800, height: 900 } );
		await openEdited( page, id, ( html ) =>
			html.replace(
				/<nav class="cds--side-nav__navigation"/,
				'<nav class="other-nav"'
			)
		);
		await expect
			.poll( async () => ( await where( page ) ).inHeaderMenu )
			.toBe( true );

		await page.setViewportSize( { width: 1440, height: 900 } );
		await expect
			.poll( async () => ( await where( page ) ).inAside )
			.toBe( true );
	} );

	test( 'folds into a header menu without the Carbon wrapper class', async ( {
		page,
	} ) => {
		await page.setViewportSize( { width: 800, height: 900 } );
		await openEdited( page, id, ( html ) =>
			html.replace(
				/class="awt-header-nav wp-block-awt-header-nav"/,
				'class="wp-block-awt-header-nav"'
			)
		);
		await expect
			.poll( async () => ( await where( page ) ).inHeaderMenu )
			.toBe( true );
	} );

	test( 'folds at the width the design system sets', async ( { page } ) => {
		// 40rem: 640px.
		await page.setViewportSize( { width: 500, height: 900 } );
		await openEdited( page, id, ( html ) =>
			html.replace(
				/<aside class="([^"]*wp-block-awt-side-nav)"/,
				'<aside style="--awt-side-nav-fold: 40rem" class="$1"'
			)
		);
		await expect
			.poll( async () => ( await where( page ) ).inHeaderMenu )
			.toBe( true );

		// 800px is below Carbon's 66rem but above this system's 40rem: the
		// nav goes back to its own panel.
		await page.setViewportSize( { width: 800, height: 900 } );
		await expect
			.poll( async () => ( await where( page ) ).inAside )
			.toBe( true );
	} );
} );
