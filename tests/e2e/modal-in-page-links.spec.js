/**
 * A link in a modal to a part of the same page closes the modal.
 *
 * The address changed and the page scrolled, but the modal stayed open over
 * it, with the page inert and its scrolling off, so for the visitor nothing
 * happened. The modals the link leads out of now close, and focus goes on
 * from the target, not from the button that opened the modal.
 */

const { test, expect } = require( './fixtures' );

const text = ( t ) =>
	`<!-- wp:paragraph --><p>${ t }</p><!-- /wp:paragraph -->`;
const html = ( h ) => `<!-- wp:html -->${ h }<!-- /wp:html -->`;
const CONTENT = `
<!-- wp:awt/modal-opener {"text":"Open outer","modalId":"outer"} /-->
<!-- wp:awt/modal {"id":"outer","heading":"Outer","primaryAction":"See prices","primaryHref":"#pricing"} -->
${ html(
	'<p><a href="#in-outer">Down here</a> <a href="#other">The other modal</a> <a href="#pric%69ng">Encoded</a> <a href="#nowhere">Nowhere</a> <a href="#pricing" id="gate-cancelled">Cancelled</a> <a href="/?gate=away#pricing" id="gate-away">Another page</a></p>'
) }
<!-- wp:awt/modal-opener {"text":"Open inner","modalId":"inner"} /-->
<!-- wp:awt/modal {"id":"inner","heading":"Inner","primaryAction":"","secondaryAction":""} -->
${ html(
	'<p><a href="#in-outer">Back to the outer one</a> <a href="#pricing">Out to the page</a></p>'
) }
<!-- /wp:awt/modal -->
${ html( '<p id="in-outer">In the outer modal.</p>' ) }
<!-- /wp:awt/modal -->
<!-- wp:awt/modal-opener {"text":"Open other","modalId":"other"} /-->
<!-- wp:awt/modal {"id":"other","heading":"Other","primaryAction":"","secondaryAction":""} -->
${ text( 'The other one.' ) }
<!-- /wp:awt/modal -->
<!-- wp:spacer {"height":"1500px"} --><div style="height:1500px" aria-hidden="true" class="wp-block-spacer"></div><!-- /wp:spacer -->
<!-- wp:heading {"anchor":"pricing"} --><h2 class="wp-block-heading" id="pricing">Pricing</h2><!-- /wp:heading -->
${ html( '<p><a href="#after">First link after it</a></p>' ) }
<!-- wp:spacer {"height":"1500px"} --><div style="height:1500px" aria-hidden="true" class="wp-block-spacer"></div><!-- /wp:spacer -->
`;

test.describe( 'Links in a modal to the same page', () => {
	let url;

	test.beforeAll( async ( { requestUtils } ) => {
		const created = await requestUtils.createPage( {
			title: 'gate: modal, links to the same page',
			content: CONTENT,
			status: 'publish',
		} );
		url = `/?page_id=${ created.id }`;
	} );

	const link = ( page, name ) =>
		page.getByRole( 'link', { name, exact: true } );
	const openIds = ( page ) =>
		page.evaluate( () =>
			[ 'outer', 'inner', 'other' ].filter( ( id ) =>
				document.getElementById( id ).classList.contains( 'is-visible' )
			)
		);
	const start = async ( page, { inner = false } = {} ) => {
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await page.goto( url );
		await page.getByRole( 'button', { name: 'Open outer' } ).click();
		await expect.poll( () => openIds( page ) ).toEqual( [ 'outer' ] );
		if ( inner ) {
			await page.getByRole( 'button', { name: 'Open inner' } ).click();
			await expect
				.poll( () => openIds( page ) )
				.toEqual( [ 'outer', 'inner' ] );
		}
	};
	// The page is usable again, and the visitor is at the target.
	const expectAtPricing = async ( page ) => {
		await expect.poll( () => openIds( page ) ).toEqual( [] );
		await expect( page.locator( '#pricing' ) ).toBeInViewport();
		expect( new URL( page.url() ).hash ).toMatch( /^#pric(i|%69)ng$/ );
		await expect( page.locator( '[inert]' ) ).toHaveCount( 0 );
		expect(
			await page.evaluate( () => document.body.style.overflow )
		).toBe( '' );
		await expect(
			page.locator( '[aria-controls="outer"]' )
		).not.toBeFocused();
		await page.keyboard.press( 'Tab' );
		await expect( link( page, 'First link after it' ) ).toBeFocused();
	};

	test( 'the primary link closes the modal and goes there', async ( {
		page,
	} ) => {
		await start( page );
		await link( page, 'See prices' ).click();
		await expectAtPricing( page );

		// And again, with the address already there, from the keyboard.
		await page.locator( '[aria-controls="outer"]' ).click();
		await expect.poll( () => openIds( page ) ).toEqual( [ 'outer' ] );
		await link( page, 'See prices' ).press( 'Enter' );
		await expectAtPricing( page );
	} );

	test( 'an encoded address finds its target too', async ( { page } ) => {
		await start( page );
		await link( page, 'Encoded' ).click();
		await expectAtPricing( page );
	} );

	test( 'a target in the modal, or none, leaves it open', async ( {
		page,
	} ) => {
		await start( page );
		for ( const name of [ 'Down here', 'Nowhere' ] ) {
			await link( page, name ).click();
			expect( await openIds( page ), name ).toEqual( [ 'outer' ] );
		}
		// Escape still sends focus back to the opener.
		await page.keyboard.press( 'Escape' );
		await expect( page.locator( '[aria-controls="outer"]' ) ).toBeFocused();
	} );

	test( 'another modal takes the place of this one', async ( { page } ) => {
		await start( page );
		await link( page, 'The other modal' ).click();
		await expect.poll( () => openIds( page ) ).toEqual( [ 'other' ] );
		await expect(
			page.getByRole( 'dialog', { name: 'Other' } )
		).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect.poll( () => openIds( page ) ).toEqual( [] );
		await expect( page.locator( '[inert]' ) ).toHaveCount( 0 );
		// The link is in the first modal, closed by now: its button has focus.
		await expect( page.locator( '[aria-controls="outer"]' ) ).toBeFocused();
	} );

	test( 'of two modals, only those the target is not in close', async ( {
		page,
	} ) => {
		await start( page, { inner: true } );
		await link( page, 'Back to the outer one' ).click();
		await expect.poll( () => openIds( page ) ).toEqual( [ 'outer' ] );

		await start( page, { inner: true } );
		await link( page, 'Out to the page' ).click();
		await expectAtPricing( page );
	} );

	test( 'a new tab, a cancelled click and another page are left alone', async ( {
		page,
		context,
	} ) => {
		await start( page );
		const opened = context.waitForEvent( 'page' );
		await link( page, 'See prices' ).click( {
			modifiers: [ 'ControlOrMeta' ],
		} );
		await ( await opened ).close();
		expect( await openIds( page ) ).toEqual( [ 'outer' ] );

		// Cancelled as late as a script can, on the document.
		await page.evaluate( () =>
			document.addEventListener( 'click', ( e ) => {
				if ( e.target.closest( '#gate-cancelled, #gate-away' ) ) {
					e.preventDefault();
				}
			} )
		);
		for ( const id of [ '#gate-cancelled', '#gate-away' ] ) {
			await page.locator( id ).click();
			expect( await openIds( page ), id ).toEqual( [ 'outer' ] );
		}
	} );
} );
