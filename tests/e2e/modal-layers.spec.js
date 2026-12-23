/**
 * Escape closes only what is on top of a modal, and a modal closes only when
 * it is asked to.
 *
 * - Every open modal heard Escape, so it closed a modal opened from another
 *   one together with the one under it. An open menu, list, tooltip or native
 *   dialog in a modal took the modal with it.
 * - Closing the modal on top let the page behind the other one scroll again.
 * - Text dragged out of a field and let go on the backdrop closed the modal
 *   over what was typed: the browser's click for that press is on the backdrop.
 * - The Close button looked for Carbon's class, so it did nothing in another
 *   design system's markup.
 * - WordPress's enlarged image, opened from an Image in a modal, was made inert
 *   with the page and could not be closed.
 * - A link in a modal to a part of the same page went there behind the modal,
 *   which stayed open over it.
 */

const { test, expect } = require( './fixtures' );

const text = ( t ) =>
	`<!-- wp:paragraph --><p>${ t }</p><!-- /wp:paragraph -->`;
const OPTIONS = JSON.stringify( [
	{ label: 'One', value: '1' },
	{ label: 'Two', value: '2' },
] );
const CONTENT = `
<!-- wp:awt/modal-opener {"text":"Open outer","modalId":"outer"} /-->
<!-- wp:awt/modal {"id":"outer","heading":"Outer","primaryAction":"Save","size":"lg"} -->
<!-- wp:awt/modal-opener {"text":"Open inner","modalId":"inner"} /-->
<!-- wp:awt/modal {"id":"inner","heading":"Inner","primaryAction":"Done","secondaryAction":""} -->
${ text( 'Inner text.' ) }
<!-- /wp:awt/modal -->
<!-- wp:awt/text-input {"label":"Name","name":"gate_name"} /-->
<!-- wp:awt/menu-button {"label":"Menu"} /-->
<!-- wp:awt/dropdown {"label":"Pick","options":${ OPTIONS }} /-->
<!-- wp:awt/tooltip {"triggerText":"Tip","description":"Tooltip text"} /-->
<!-- wp:awt/toggletip {"label":"More","description":"Toggletip text"} /-->
<!-- wp:awt/tag {"text":"${ 'A very long tag label that is cut off '.repeat(
	3
) }"} /-->
<!-- wp:image {"lightbox":{"enabled":true},"width":"60px"} --><figure class="wp-block-image is-resized"><img src="/wp-content/themes/awt/screenshot.png" alt="A picture" style="width:60px"/></figure><!-- /wp:image -->
<!-- wp:html --><button type="button" id="gate-native">Native</button><dialog id="gate-dialog"><p>Native dialog</p><button type="button">In it</button></dialog><!-- /wp:html -->
<!-- /wp:awt/modal -->
`;

const isOpen = ( page, id ) =>
	page
		.locator( `#${ id }` )
		.evaluate( ( el ) => el.classList.contains( 'is-visible' ) );
const pageScrolls = ( page ) =>
	page.evaluate( () => document.body.style.overflow !== 'hidden' );

test.describe( 'Modal layers', () => {
	let url;

	test.beforeAll( async ( { requestUtils } ) => {
		const created = await requestUtils.createPage( {
			title: 'gate: modal layers',
			content: CONTENT,
			status: 'publish',
		} );
		url = `/?page_id=${ created.id }`;
	} );

	const button = ( page, name ) => page.getByRole( 'button', { name } );

	const openOuter = async ( page ) => {
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await page.goto( url );
		await button( page, 'Open outer' ).click();
		await expect( page.locator( '#outer' ) ).toHaveClass( /is-visible/ );
	};

	test( 'Escape closes a modal opened from another one first', async ( {
		page,
	} ) => {
		await openOuter( page );
		await button( page, 'Open inner' ).click();
		await expect.poll( () => isOpen( page, 'inner' ) ).toBe( true );
		expect( await pageScrolls( page ) ).toBe( false );

		await page.keyboard.press( 'Escape' );
		expect( await isOpen( page, 'inner' ) ).toBe( false );
		expect( await isOpen( page, 'outer' ) ).toBe( true );
		await expect( button( page, 'Open inner' ) ).toBeFocused();
		expect( await pageScrolls( page ) ).toBe( false );

		await page.keyboard.press( 'Escape' );
		expect( await isOpen( page, 'outer' ) ).toBe( false );
		await expect( button( page, 'Open outer' ) ).toBeFocused();
		expect( await pageScrolls( page ) ).toBe( true );
	} );

	test( 'a key held down closes one modal, not both', async ( { page } ) => {
		await openOuter( page );
		await button( page, 'Open inner' ).click();
		await expect.poll( () => isOpen( page, 'inner' ) ).toBe( true );
		await page.keyboard.down( 'Escape' );
		await page.keyboard.down( 'Escape' );
		await page.keyboard.up( 'Escape' );
		expect( await isOpen( page, 'inner' ) ).toBe( false );
		expect( await isOpen( page, 'outer' ) ).toBe( true );
	} );

	// Each: how it is opened, and whether it is open.
	const INSIDE = {
		'Menu button': {
			open: ( page ) => button( page, 'Menu' ).press( 'Enter' ),
			shown: ( page ) => page.locator( '#outer [role="menu"]' ),
		},
		Dropdown: {
			open: ( page ) =>
				page.locator( '#outer [role="combobox"]' ).press( 'Enter' ),
			shown: ( page ) => page.locator( '#outer [role="listbox"]' ),
		},
		Tooltip: {
			open: ( page ) =>
				page.locator( '#outer .cds--tooltip button' ).focus(),
			shown: ( page ) => page.locator( '#outer [role="tooltip"]' ),
		},
		Toggletip: {
			open: ( page ) =>
				page
					.locator( '#outer .cds--toggletip-button' )
					.press( 'Enter' ),
			shown: ( page ) => page.locator( '#outer .cds--toggletip--open' ),
		},
		'cut-off Tag': {
			open: ( page ) =>
				page
					.locator( '#outer .cds--tag .cds--definition-term' )
					.press( 'Enter' ),
			shown: ( page ) =>
				page.locator( '#outer .cds--tag .cds--popover--open' ),
		},
		'enlarged image': {
			open: ( page ) =>
				page.locator( '#outer .lightbox-trigger' ).press( 'Enter' ),
			shown: ( page ) => page.locator( '.wp-lightbox-overlay.active' ),
		},
		'native dialog': {
			open: async ( page ) => {
				await page.evaluate( () =>
					document
						.getElementById( 'gate-native' )
						.addEventListener( 'click', () =>
							document.getElementById( 'gate-dialog' ).showModal()
						)
				);
				await button( page, 'Native' ).click();
			},
			shown: ( page ) => page.locator( '#gate-dialog' ),
		},
	};
	for ( const [ name, { open, shown } ] of Object.entries( INSIDE ) ) {
		test( `Escape closes an open ${ name } in a modal, then the modal`, async ( {
			page,
		} ) => {
			await openOuter( page );
			await open( page );
			await expect( shown( page ) ).toBeVisible();
			await page.keyboard.press( 'Escape' );
			await expect( shown( page ) ).toBeHidden();
			expect( await isOpen( page, 'outer' ) ).toBe( true );
			await page.keyboard.press( 'Escape' );
			expect( await isOpen( page, 'outer' ) ).toBe( false );
		} );
	}

	test( 'Escape leaves a menu open on the page behind the modal', async ( {
		page,
	} ) => {
		await page.setViewportSize( { width: 390, height: 800 } );
		await page.goto( url );
		const menu = page.locator( '.awt-header-nav__trigger' );
		await menu.click();
		await expect( menu ).toHaveAttribute( 'aria-expanded', 'true' );
		// As a button in the header does.
		await menu.evaluate( ( source ) =>
			source.ownerDocument.dispatchEvent(
				new CustomEvent( 'awt:toggle-panel', {
					detail: { id: 'outer', source },
				} )
			)
		);
		await expect.poll( () => isOpen( page, 'outer' ) ).toBe( true );
		await page.keyboard.press( 'Escape' );
		expect( await isOpen( page, 'outer' ) ).toBe( false );
		await expect( menu ).toHaveAttribute( 'aria-expanded', 'true' );
		await page.keyboard.press( 'Escape' );
		await expect( menu ).toHaveAttribute( 'aria-expanded', 'false' );
	} );

	test( 'only a press that begins and ends on the backdrop closes it', async ( {
		page,
	} ) => {
		await openOuter( page );
		const field = page.locator( '#outer input[name="gate_name"]' );
		await field.fill( 'Typed text' );
		const box = await field.boundingBox();
		const inField = [ box.x + 60, box.y + box.height / 2 ];
		const backdrop = [ 20, 400 ];
		const drag = async ( from, to ) => {
			await page.mouse.move( ...from );
			await page.mouse.down();
			await page.mouse.move( ...to, { steps: 5 } );
			await page.mouse.up();
		};

		await drag( inField, backdrop );
		expect( await isOpen( page, 'outer' ) ).toBe( true );
		await expect( field ).toHaveValue( 'Typed text' );
		await drag( backdrop, inField );
		expect( await isOpen( page, 'outer' ) ).toBe( true );

		await page.mouse.click( ...backdrop );
		expect( await isOpen( page, 'outer' ) ).toBe( false );
	} );

	test( 'a modal closed under another one leaves the page as it is', async ( {
		page,
	} ) => {
		await openOuter( page );
		await button( page, 'Open inner' ).click();
		await expect.poll( () => isOpen( page, 'inner' ) ).toBe( true );
		// A script closes the outer one.
		await page.evaluate( () =>
			document.dispatchEvent(
				new CustomEvent( 'awt:toggle-panel', {
					detail: { id: 'outer' },
				} )
			)
		);
		const opener = page.locator( '[aria-controls="outer"]' );
		const behindIsInert = () =>
			opener.evaluate( ( el ) => !! el.closest( '[inert]' ) );
		expect( await isOpen( page, 'outer' ) ).toBe( false );
		expect( await isOpen( page, 'inner' ) ).toBe( true );
		expect( await behindIsInert() ).toBe( true );
		expect( await pageScrolls( page ) ).toBe( false );
		expect(
			await page
				.locator( '#inner' )
				.evaluate( ( el ) =>
					el.contains( el.ownerDocument.activeElement )
				)
		).toBe( true );

		// Its own opener went with the outer one, so focus goes to that one's.
		await page.keyboard.press( 'Escape' );
		expect( await isOpen( page, 'inner' ) ).toBe( false );
		expect( await behindIsInert() ).toBe( false );
		expect( await pageScrolls( page ) ).toBe( true );
		await expect( opener ).toBeFocused();
		await expect( page.locator( '[inert]' ) ).toHaveCount( 0 );
	} );

	test( 'its buttons close it in another design system’s markup', async ( {
		page,
	} ) => {
		await page.route( `**${ url }`, async ( route ) => {
			const response = await route.fetch();
			await route.fulfill( {
				response,
				body: ( await response.text() ).replace(
					/cds--modal(?=[ "-])/g,
					'gate-modal'
				),
			} );
		} );
		await page.goto( url );
		for ( const name of [ 'Close', 'Cancel', 'Save' ] ) {
			await page.locator( '[aria-controls="outer"]' ).click();
			await expect.poll( () => isOpen( page, 'outer' ) ).toBe( true );
			await page
				.locator( '#outer > [role="dialog"]' )
				.getByRole( 'button', { name, exact: true } )
				.first()
				.click();
			expect( await isOpen( page, 'outer' ), name ).toBe( false );
		}
	} );
} );
