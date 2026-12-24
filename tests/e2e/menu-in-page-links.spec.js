/**
 * A link in the header to a part of the same page closes the menu it is in.
 *
 * No new page loads, so the slide-out menu stayed open and covered the place
 * the visitor asked for: with a side nav folded into the menu ("On this page")
 * and with the menu's own items (reported 2026-12-24). A dropdown on a wide
 * screen had the same problem in Safari, which follows the link without moving
 * focus. Focus goes on from the target, not from the menu button.
 *
 * The page also scrolls there at once for a visitor who asked for less motion.
 *
 * Runs in the `webkit` project too: Safari does not focus a pressed link.
 */

const { test, expect } = require( './fixtures' );

const html = ( h ) => `<!-- wp:html -->${ h }<!-- /wp:html -->`;
const spacer =
	'<!-- wp:spacer {"height":"1500px"} --><div style="height:1500px" aria-hidden="true" class="wp-block-spacer"></div><!-- /wp:spacer -->';
const CONTENT = `
<!-- wp:awt/side-nav {"ariaLabel":"On this page"} -->
<!-- wp:awt/side-nav-link {"text":"Method","href":"#method"} /-->
<!-- wp:awt/side-nav-link {"text":"Encoded","href":"#m%65thod"} /-->
<!-- wp:awt/side-nav-link {"text":"Nowhere","href":"#nowhere"} /-->
<!-- /wp:awt/side-nav -->
<!-- wp:awt/modal {"id":"demo","heading":"Get a demo","primaryAction":"","secondaryAction":""} -->
<!-- wp:paragraph --><p>Hello.</p><!-- /wp:paragraph -->
<!-- /wp:awt/modal -->
${ spacer }
<!-- wp:heading {"anchor":"method"} --><h2 class="wp-block-heading" id="method">Method</h2><!-- /wp:heading -->
${ html( '<p><button type="button">First button after it</button></p>' ) }
${ spacer }
`;

const TRIGGER = '.awt-header-nav__trigger';
const NAV = '.awt-header-nav > nav';

test.describe( 'Links in the header to the same page', () => {
	// Logged out: the admin bar is first on Tab otherwise.
	test.use( { storageState: { cookies: [], origins: [] } } );

	let url;

	test.beforeAll( async ( { requestUtils } ) => {
		const created = await requestUtils.createPage( {
			title: 'gate: menu, links to the same page',
			content: CONTENT,
			status: 'publish',
		} );
		url = `/?page_id=${ created.id }`;
	} );

	const sideLink = ( page, name ) =>
		page
			.getByRole( 'navigation', { name: 'On this page' } )
			.getByRole( 'link', { name, exact: true } );
	const open = async ( page, width ) => {
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await page.setViewportSize( { width, height: 800 } );
		await page.goto( url );
	};
	const openMenu = async ( page ) => {
		await page.locator( TRIGGER ).click();
		await expect( page.locator( TRIGGER ) ).toHaveAttribute(
			'aria-expanded',
			'true'
		);
		// The end of the slide.
		await expect
			.poll( () =>
				page
					.locator( NAV )
					.evaluate( ( nav ) => nav.getBoundingClientRect().left )
			)
			.toBe( 0 );
	};
	const isOpen = async ( page ) =>
		( await page.locator( TRIGGER ).getAttribute( 'aria-expanded' ) ) ===
		'true';
	// The menu is out of the way, and the visitor is at the target.
	const expectAtMethod = async ( page ) => {
		await expect( page.locator( TRIGGER ) ).toHaveAttribute(
			'aria-expanded',
			'false'
		);
		await expect( page.locator( NAV ) ).toBeHidden();
		await expect( page.locator( '#method' ) ).toBeInViewport();
		// Time for the menu to send focus back to its button, which it must
		// not do here.
		await page.waitForTimeout( 200 );
		await expect( page.locator( TRIGGER ) ).not.toBeFocused();
		// Safari's Tab skips buttons and links; Option+Tab does not.
		const engine = page.context().browser().browserType().name();
		await page.keyboard.press( engine === 'webkit' ? 'Alt+Tab' : 'Tab' );
		await expect(
			page.getByRole( 'button', { name: 'First button after it' } )
		).toBeFocused();
	};

	test( 'a folded side nav link closes the menu and goes there', async ( {
		page,
	} ) => {
		await open( page, 390 );
		for ( const name of [ 'Method', 'Encoded' ] ) {
			await openMenu( page );
			await sideLink( page, name ).click();
			await expectAtMethod( page );
		}

		// And again, with the address already there, from the keyboard.
		await openMenu( page );
		await sideLink( page, 'Encoded' ).press( 'Enter' );
		await expectAtMethod( page );
	} );

	test( 'a menu item of the header does too', async ( { page } ) => {
		await open( page, 390 );
		await page
			.locator( `${ NAV } > ul > li > a[href]` )
			.first()
			.evaluate( ( a ) => a.setAttribute( 'href', '#method' ) );
		await openMenu( page );
		await page.locator( `${ NAV } > ul > li > a[href]` ).first().click();
		await expectAtMethod( page );
	} );

	test( 'a missing target, a new tab and a cancelled click leave it open', async ( {
		page,
		context,
	} ) => {
		await open( page, 390 );
		await openMenu( page );
		await sideLink( page, 'Nowhere' ).click();
		expect( await isOpen( page ) ).toBe( true );

		const opened = context.waitForEvent( 'page' );
		await sideLink( page, 'Method' ).click( {
			modifiers: [ 'ControlOrMeta' ],
		} );
		await ( await opened ).close();
		expect( await isOpen( page ) ).toBe( true );

		// Cancelled as late as a script can, on the document.
		await page.evaluate( () =>
			document.addEventListener( 'click', ( e ) => e.preventDefault() )
		);
		await sideLink( page, 'Method' ).click();
		expect( await isOpen( page ) ).toBe( true );

		// Escape still sends focus back to the button.
		await sideLink( page, 'Method' ).focus();
		await page.keyboard.press( 'Escape' );
		await expect( page.locator( TRIGGER ) ).toBeFocused();
	} );

	test( 'a link in a dropdown closes the dropdown', async ( { page } ) => {
		await open( page, 1440 );
		const title = page.locator( `${ NAV } [aria-controls]` ).first();
		const item = page.locator( `${ NAV } [aria-controls] + ul a` ).first();
		await item.evaluate( ( a ) => a.setAttribute( 'href', '#method' ) );
		await title.click();
		await expect( title ).toHaveAttribute( 'aria-expanded', 'true' );
		await item.click();
		await expect( title ).toHaveAttribute( 'aria-expanded', 'false' );
		await expect( page.locator( '#method' ) ).toBeInViewport();
	} );

	test( 'a link to a modal closes the menu, and focus comes back to its button', async ( {
		page,
	} ) => {
		const dialog = page.getByRole( 'dialog', { name: 'Get a demo' } );
		await open( page, 390 );
		const items = page.locator( `${ NAV } > ul > li > a[href]` );
		await items
			.first()
			.evaluate( ( a ) => a.setAttribute( 'href', '#demo' ) );
		await openMenu( page );
		await items.first().click();
		await expect( dialog ).toBeVisible();
		await expect( page.locator( NAV ) ).toBeHidden();
		await page.keyboard.press( 'Escape' );
		await expect( dialog ).toBeHidden();
		await expect( page.locator( TRIGGER ) ).toBeFocused();

		// The same from a dropdown on a wide screen.
		await open( page, 1440 );
		const title = page.locator( `${ NAV } [aria-controls]` ).first();
		const item = page.locator( `${ NAV } [aria-controls] + ul a` ).first();
		await item.evaluate( ( a ) => a.setAttribute( 'href', '#demo' ) );
		await title.click();
		await item.click();
		await expect( dialog ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( title ).toBeFocused();
		await expect( title ).toHaveAttribute( 'aria-expanded', 'false' );
	} );

	test( 'the page scrolls smoothly unless the visitor asked for less motion', async ( {
		page,
	} ) => {
		await open( page, 1440 );
		const behavior = () =>
			page.evaluate(
				() =>
					window.getComputedStyle( document.documentElement )
						.scrollBehavior
			);
		expect( await behavior() ).toBe( 'auto' );
		await page.emulateMedia( { reducedMotion: 'no-preference' } );
		expect( await behavior() ).toBe( 'smooth' );
	} );
} );
