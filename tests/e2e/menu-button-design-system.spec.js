/**
 * The Menu button's script works with another design system's markup, and its
 * items can be links.
 *
 * view.js found the button, the menu and its items by Carbon's classes, so
 * nothing opened when another design system drew the block. They are now found
 * by the store's region and their ARIA roles, and the side the menu opens on
 * can come from the context. An item drawn as `<a role="menuitem" href>` is
 * followed by the browser, so it can be opened in a new tab; Space opens it
 * too; and a listener can still cancel `awt:menu-select`.
 *
 * The page is served as such a design system would draw it: the served HTML
 * is rewritten before the browser reads it.
 */

const { test, expect } = require( './fixtures' );

const ITEMS = [
	{ label: 'Guides', value: 'guides', link: '/?gate=guides' },
	{ label: 'Prices', value: 'prices', link: '/?gate=prices' },
	{ label: 'Print', value: 'print' },
];
// Space above, so the menu has room on either side.
const CONTENT = `<!-- wp:spacer {"height":"300px"} --><div style="height:300px" aria-hidden="true" class="wp-block-spacer"></div><!-- /wp:spacer -->
<!-- wp:awt/menu-button ${ JSON.stringify( {
	label: 'Actions',
	items: ITEMS,
} ) } /-->`;

// Another design system's markup: no Carbon class, linked items as links, and
// the side in the context.
const redraw = ( html ) =>
	html
		.replace(
			/(<div [^>]*data-wp-interactive="awt\/menu-button"[^>]*data-wp-context=')\{/,
			'$1{&quot;menuAlignment&quot;:&quot;top-end&quot;,'
		)
		.replace(
			/<button type="button" class="cds--menu-item__button" data-value="([^"]*)" data-link="([^"]*)"([^>]*)>(.*?)<\/button>/g,
			'<a class="gate-link" data-value="$1" href="$2"$3>$4</a>'
		)
		.replace( /class="cds--menu-button"/, 'class="gate-menu-button"' )
		.replace(
			/class="[^"]*cds--menu-button__trigger"/,
			'class="gate-trigger"'
		)
		.replace( /class="cds--menu cds--menu--bottom"/, 'class="gate-menu"' )
		.replace( /class="cds--menu-item"/g, 'class="gate-item"' )
		.replace( /class="cds--menu-item__button"/g, 'class="gate-action"' );

async function openPage( { page, requestUtils }, rewrite ) {
	const created = await requestUtils.createPage( {
		title: 'gate: menu button, another design system',
		content: CONTENT,
		status: 'publish',
	} );
	const url = `/?page_id=${ created.id }`;
	// Tall enough for the menu to fit on either side of the button: with no
	// room it opens on the other one.
	await page.setViewportSize( { width: 1280, height: 1200 } );
	if ( rewrite ) {
		await page.route( `**${ url }`, async ( route ) => {
			const response = await route.fetch();
			await route.fulfill( {
				response,
				body: rewrite( await response.text() ),
			} );
		} );
	}
	await page.goto( url );
	await page.evaluate( () => {
		window.gateEvents = [];
		document.addEventListener( 'awt:menu-select', ( e ) => {
			window.gateEvents.push( e.detail );
			if ( window.gateCancel ) {
				e.preventDefault();
			}
		} );
	} );
	const trigger = page.getByRole( 'button', { name: 'Actions' } );
	return {
		// Where it ended up: WordPress can redirect to the page's own address.
		url: page.url(),
		trigger,
		menu: page.locator( 'main [role="menu"]' ),
		item: ( name ) => page.getByRole( 'menuitem', { name } ),
		open: async () => {
			await trigger.focus();
			await page.keyboard.press( 'Enter' );
		},
		events: () => page.evaluate( () => window.gateEvents ),
	};
}

test( 'the menu works with another design system’s markup', async ( {
	page,
	requestUtils,
} ) => {
	const { trigger, menu, item, open, events } = await openPage(
		{ page, requestUtils },
		redraw
	);
	// The page is drawn as intended.
	await expect( page.locator( 'main .gate-link' ) ).toHaveCount( 2 );
	await expect(
		page.locator( 'main .wp-block-awt-menu-button [class*="cds--menu"]' )
	).toHaveCount( 0 );
	await expect( menu ).toBeHidden();

	await open();
	await expect( menu ).toBeVisible();
	await expect( trigger ).toHaveAttribute( 'aria-expanded', 'true' );
	await expect( item( 'Guides' ) ).toBeFocused();
	for ( const [ key, name ] of [
		[ 'ArrowDown', 'Prices' ],
		[ 'End', 'Print' ],
		[ 'ArrowDown', 'Guides' ],
		[ 'ArrowUp', 'Print' ],
		[ 'Home', 'Guides' ],
	] ) {
		await page.keyboard.press( key );
		await expect( item( name ), key ).toBeFocused();
	}

	// It opens above, with the right edges together, as the context says.
	await expect
		.poll( async () => {
			const t = await trigger.boundingBox();
			const m = await menu.boundingBox();
			return [
				m.y + m.height <= t.y,
				Math.abs( m.x + m.width - t.x - t.width ) < 2,
			];
		} )
		.toEqual( [ true, true ] );
	// No Carbon class of the open state on this trigger.
	await expect( trigger ).toHaveClass( 'gate-trigger' );

	await page.keyboard.press( 'Escape' );
	await expect( menu ).toBeHidden();
	await expect( trigger ).toBeFocused();

	// An item with no link closes the menu and says what was chosen.
	await open();
	await item( 'Print' ).click();
	await expect( menu ).toBeHidden();
	await expect( trigger ).toBeFocused();
	expect( await events() ).toEqual( [ { value: 'print', link: null } ] );
} );

test( 'an item that is a link is followed by the browser', async ( {
	page,
	context,
	requestUtils,
} ) => {
	const { url, trigger, menu, item, open, events } = await openPage(
		{ page, requestUtils },
		redraw
	);

	// In a new tab: this page stays, and focus goes back to the button.
	await open();
	const opened = context.waitForEvent( 'page' );
	await item( 'Guides' ).click( { modifiers: [ 'ControlOrMeta' ] } );
	const tab = await opened;
	await expect.poll( () => tab.url() ).toContain( 'gate=guides' );
	await tab.close();
	expect( page.url() ).toBe( url );
	await expect( menu ).toBeHidden();
	await expect( trigger ).toBeFocused();
	const [ { value, link } ] = await events();
	expect( value ).toBe( 'guides' );
	expect( link ).toContain( '/?gate=guides' );

	// Cancelled by a listener: no navigation, focus back on the button.
	await page.evaluate( () => ( window.gateCancel = true ) );
	for ( const key of [ 'Enter', ' ' ] ) {
		await open();
		await expect( item( 'Guides' ) ).toBeFocused();
		await page.keyboard.press( key );
		await expect( menu ).toBeHidden();
		await expect( trigger ).toBeFocused();
	}
	await page.waitForTimeout( 300 );
	expect( page.url() ).toBe( url );
	expect( await events() ).toHaveLength( 3 );
	await page.evaluate( () => ( window.gateCancel = false ) );

	// Space opens it, as Enter does.
	await open();
	await page.keyboard.press( 'ArrowDown' );
	await expect( item( 'Prices' ) ).toBeFocused();
	await page.keyboard.press( ' ' );
	await page.waitForURL( /gate=prices/ );
	await page.goto( url );
	await open();
	await expect( item( 'Guides' ) ).toBeFocused();
	await page.keyboard.press( 'Enter' );
	await page.waitForURL( /gate=guides/ );
} );

test( 'Carbon’s menu keeps its classes, side and links', async ( {
	page,
	requestUtils,
} ) => {
	const { url, trigger, menu, item, open, events } = await openPage( {
		page,
		requestUtils,
	} );
	await open();
	await expect( trigger ).toHaveClass( /cds--menu-button__trigger--open/ );
	await expect
		.poll( async () => {
			const t = await trigger.boundingBox();
			const m = await menu.boundingBox();
			return [ m.y >= t.y + t.height, Math.abs( m.x - t.x ) < 2 ];
		} )
		.toEqual( [ true, true ] );
	await page.keyboard.press( 'Escape' );
	await expect( trigger ).not.toHaveClass(
		/cds--menu-button__trigger--open/
	);

	await page.evaluate( () => ( window.gateCancel = true ) );
	await open();
	await item( 'Guides' ).click();
	await expect( menu ).toBeHidden();
	await page.waitForTimeout( 300 );
	expect( page.url() ).toBe( url );
	expect( ( await events() )[ 0 ].value ).toBe( 'guides' );

	await page.evaluate( () => ( window.gateCancel = false ) );
	await open();
	await item( 'Prices' ).click();
	await page.waitForURL( /gate=prices/ );
} );
