/**
 * Nothing hangs off a 320px screen.
 *
 * 320px is the width WCAG 1.4.10 (Reflow) names, and two things were past it
 * on the site this was found on (2026-09-19):
 *
 * 1. The header row. Carbon's header assumes a short product name; a logo is
 *    a fixed-width image, so with the menu already in the drawer the row still
 *    measured 336px and the last global action sat off the side of the screen,
 *    unreachable. The logo now gives way — but only once the header is
 *    collapsed, which the second test guards: the row/drawer decision is made
 *    by measuring whether the row overflows, so a brand that could shrink at
 *    any time would remove that signal and leave the menu a row on a phone.
 *
 * 2. A button with a long label. Carbon reserves 4rem of trailing padding for
 *    an icon slot whether or not there is an icon, and caps the button at
 *    20rem — wider than a 320px screen minus the page's own padding — and
 *    nothing made it fit a narrower column.
 *
 * 3. A long word in a part that is never narrower than its longest word (the
 *    title of an expandable tile, a Tile group, 2026-12-26).
 *
 * The logo is added here rather than configured through AWT Settings because
 * the defect is in the CSS that sizes the row, not in how the logo is chosen.
 * The markup mirrors render.php: an <img class="cds--header__logo"> inside the
 * brand link.
 */

const { test, expect } = require( './fixtures' );

// 10:1, so at the header's 1.5rem logo height it wants 240px and the theme's
// own 12rem cap holds it at 192 — still far more than a 320px row has left
// once the trigger and the actions have taken theirs.
const WIDE_LOGO =
	'data:image/svg+xml,' +
	encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="24">' +
			'<rect width="240" height="24" fill="#0f62fe"/></svg>'
	);

// The theme caps a header logo at 12rem.
const CAPPED_LOGO = 192;

const addLogo = ( page ) =>
	page.evaluate( ( src ) => {
		const brand = document.querySelector( '.cds--header__name' );
		const img = document.createElement( 'img' );
		img.className = 'cds--header__logo';
		img.src = src;
		img.alt = '';
		brand.prepend( img );
		return new Promise( ( resolve ) => {
			if ( img.complete ) {
				resolve();
				return;
			}
			img.addEventListener( 'load', () => resolve() );
		} );
	}, WIDE_LOGO );

const headerFit = ( page ) =>
	page.evaluate( () => {
		const global = document.querySelector( '.cds--header__global' );
		const logo = document.querySelector( '.cds--header__logo' );
		return {
			collapsed: document.documentElement.classList.contains(
				'awt-header-collapsed'
			),
			globalRight: global.getBoundingClientRect().right,
			logoWidth: logo.getBoundingClientRect().width,
			viewport: document.documentElement.clientWidth,
		};
	} );

const LONG = 'Barrierefreiheitsstärkungsgesetz';
const TEXT = '<!-- wp:paragraph --><p>Text.</p><!-- /wp:paragraph -->';

test.describe( 'A narrow screen', () => {
	test( 'keeps every header control on it', async ( { page } ) => {
		await page.setViewportSize( { width: 320, height: 700 } );
		await page.goto( '/' );
		await addLogo( page );
		await page.evaluate( () =>
			window.dispatchEvent( new Event( 'resize' ) )
		);

		await expect
			.poll( async () => ( await headerFit( page ) ).collapsed )
			.toBe( true );
		const fit = await headerFit( page );
		expect( fit.globalRight ).toBeLessThanOrEqual( fit.viewport + 1 );
		expect( fit.logoWidth ).toBeLessThan( CAPPED_LOGO );
	} );

	test( 'leaves the logo alone while the header is a row', async ( {
		page,
	} ) => {
		await page.setViewportSize( { width: 1440, height: 700 } );
		await page.goto( '/' );
		await addLogo( page );
		await page.evaluate( () =>
			window.dispatchEvent( new Event( 'resize' ) )
		);

		const fit = await headerFit( page );
		expect( fit.collapsed ).toBe( false );
		// Its full width: what the collapse measurement has to keep seeing.
		expect( fit.logoWidth ).toBe( CAPPED_LOGO );
	} );

	test( 'keeps a long button inside its column', async ( {
		page,
		requestUtils,
	} ) => {
		const created = await requestUtils.createPage( {
			title: 'gate — a long button label',
			content:
				'<!-- wp:awt/button {"text":"Contact us to become a referrer","url":"https://example.com/"} /-->',
			status: 'publish',
		} );
		await page.setViewportSize( { width: 320, height: 700 } );
		await page.goto( `/?page_id=${ created.id }` );

		const measured = await page.evaluate( () => {
			const btn = document.querySelector( '.cds--btn' );
			const box = btn.getBoundingClientRect();
			const room = btn.parentElement.getBoundingClientRect();
			return {
				right: box.right,
				roomRight: room.right,
				pageOverflow:
					document.documentElement.scrollWidth -
					document.documentElement.clientWidth,
			};
		} );
		expect( measured.right ).toBeLessThanOrEqual( measured.roomRight + 1 );
		expect( measured.pageOverflow ).toBe( 0 );
	} );

	// A flex child, a <fieldset> and an inline block are no narrower than their
	// longest word, so a long one pushed them off the screen (reported
	// 2026-12-26 for the expandable tile). A real word, 32 letters.
	for ( const [ name, content ] of [
		[
			'an expandable tile',
			`<!-- wp:awt/tile {"variant":"expandable","summary":"${ LONG }"} -->${ TEXT }<!-- /wp:awt/tile -->`,
		],
		[
			'a Tile group',
			`<!-- wp:awt/tile-group --><!-- wp:awt/tile {"variant":"selectable","groupName":"g"} --><!-- wp:heading {"level":3} --><h3 class="wp-block-heading">${ LONG }</h3><!-- /wp:heading --><!-- /wp:awt/tile --><!-- /wp:awt/tile-group -->`,
		],
		[
			'a Notification',
			`<!-- wp:awt/notification {"title":"${ LONG }","subtitle":"${ LONG }"} /-->`,
		],
		[
			'a Menu button',
			`<!-- wp:awt/menu-button {"label":"${ LONG }","items":[{"label":"One"}]} /-->`,
		],
		[
			'a Pricing tile badge',
			`<!-- wp:awt/pricing-tile {"tierName":"Pro","badge":"${ LONG }"} /-->`,
		],
	] ) {
		test( `breaks a long word in ${ name }`, async ( {
			page,
			requestUtils,
		} ) => {
			const created = await requestUtils.createPage( {
				title: `gate: a long word in ${ name }`,
				content,
				status: 'publish',
			} );
			await page.setViewportSize( { width: 320, height: 700 } );
			await page.goto( `/?page_id=${ created.id }` );
			// Larger text, as a visitor may set: the tile's title fits at 100%.
			await page.addStyleTag( {
				content: 'html { font-size: 125% !important; }',
			} );
			await expect(
				page.getByText( LONG ).filter( { visible: true } ).last()
			).toBeVisible();
			expect(
				await page.evaluate( () => {
					const { clientWidth } = document.documentElement;
					// What a visitor must see whole, the hidden parts left out.
					return [
						...document.querySelectorAll(
							'[class*="wp-block-awt-"]:not(header *, footer *), [class*="wp-block-awt-"]:not(header *, footer *) *'
						),
					]
						.filter( ( el ) => {
							const box = el.getBoundingClientRect();
							return box.width && box.right > clientWidth + 1;
						} )
						.map( ( el ) => el.className.baseVal ?? el.className );
				} )
			).toEqual( [] );
		} );
	}
} );
