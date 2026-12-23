/**
 * An open menu or list stays on the screen, and its current item can be seen.
 *
 * Both are `position: fixed`, so the page cannot scroll to a part that runs
 * off. A Menu button with 20 items hid the first eight at 1280 by 800, and at
 * 320 by 256 (1280 by 1024 at 400% zoom) a menu of eight and a Dropdown lost
 * their first ones too: the focused item was off the screen (WCAG 2.4.7,
 * 2.4.11). A list with no room now gets the height there is and scrolls; one
 * that fits is left alone.
 */

const AxeBuilder = require( '@axe-core/playwright' ).default;
const { test, expect } = require( './fixtures' );

const list = ( n, key ) =>
	Array.from( { length: n }, ( _, i ) => ( {
		label: `${ key } ${ i + 1 }`,
		value: String( i + 1 ),
	} ) );
const spacer = ( height ) =>
	`<!-- wp:spacer {"height":"${ height }px"} --><div style="height:${ height }px" aria-hidden="true" class="wp-block-spacer"></div><!-- /wp:spacer -->`;
const CONTENT = [
	spacer( 200 ),
	`<!-- wp:awt/menu-button ${ JSON.stringify( {
		label: 'Few',
		items: list( 3, 'Item' ),
	} ) } /-->`,
	`<!-- wp:awt/menu-button ${ JSON.stringify( {
		label: 'Many',
		items: list( 20, 'Item' ),
	} ) } /-->`,
	`<!-- wp:awt/dropdown ${ JSON.stringify( {
		label: 'Pick',
		options: list( 20, 'Option' ),
	} ) } /-->`,
	spacer( 900 ),
].join( '\n' );

// The open list, and whether its current item (focused, or the one the
// Dropdown points at) is fully inside both the list and the screen.
const STATE = ( body ) => {
	const active = body.ownerDocument.activeElement;
	const pointed = active.getAttribute( 'aria-activedescendant' );
	const item = pointed ? document.getElementById( pointed ) : active;
	const box = item.closest( '[role="menu"], [role="listbox"]' );
	if ( ! box ) {
		return null;
	}
	const i = item.getBoundingClientRect();
	const b = box.getBoundingClientRect();
	return {
		item: item.textContent.trim(),
		seen:
			i.height > 0 &&
			i.top >= Math.max( 0, b.top ) - 1 &&
			i.bottom <= Math.min( window.innerHeight, b.bottom ) + 1,
		onScreen: b.top >= 0 && b.bottom <= window.innerHeight,
		scrolls: box.scrollHeight > box.clientHeight + 1,
		limited: box.style.maxHeight !== '' || box.style.overflowY !== '',
	};
};

async function openPage( { page, requestUtils }, width, height ) {
	const created = await requestUtils.createPage( {
		title: 'gate: menus and lists fit the screen',
		content: CONTENT,
		status: 'publish',
	} );
	await page.emulateMedia( { reducedMotion: 'reduce' } );
	await page.setViewportSize( { width, height } );
	await page.goto( `/?page_id=${ created.id }` );
}

// Open with Enter, then arrow through all the items, checking each.
async function walk( page, trigger, key, count ) {
	await trigger.focus();
	await page.keyboard.press( 'Enter' );
	for ( let i = 1; i <= count; i++ ) {
		await expect
			.poll(
				() => page.locator( 'body' ).evaluate( STATE ),
				`${ key } ${ i }`
			)
			.toMatchObject( {
				item: `${ key } ${ i }`,
				seen: true,
				onScreen: true,
			} );
		if ( i < count ) {
			await page.keyboard.press( 'ArrowDown' );
		}
	}
	return page.locator( 'body' ).evaluate( STATE );
}

for ( const [ width, height ] of [
	[ 1280, 720 ],
	[ 320, 256 ],
] ) {
	test( `menus and lists stay on a ${ width } by ${ height } screen`, async ( {
		page,
		requestUtils,
	} ) => {
		await openPage( { page, requestUtils }, width, height );
		const button = ( name ) => page.getByRole( 'button', { name } );

		// A long menu scrolls.
		const many = await walk( page, button( 'Many' ), 'Item', 20 );
		expect( many ).toMatchObject( { scrolls: true, limited: true } );
		const { violations } = await new AxeBuilder( { page } )
			.include(
				'main .wp-block-awt-menu-button:has([aria-expanded="true"])'
			)
			.analyze();
		expect( violations ).toEqual( [] );
		// Home brings the first one back, and closing takes the limit off.
		await page.keyboard.press( 'Home' );
		await expect
			.poll( () => page.locator( 'body' ).evaluate( STATE ) )
			.toMatchObject( { item: 'Item 1', seen: true } );
		await page.keyboard.press( 'Escape' );
		await expect( button( 'Many' ) ).toBeFocused();
		expect(
			await page
				.locator( 'main [role="menu"]' )
				.nth( 1 )
				.evaluate( ( el ) => [
					el.style.maxHeight,
					el.style.overflowY,
				] )
		).toEqual( [ '', '' ] );

		// A menu that fits is left as it is.
		const few = await walk( page, button( 'Few' ), 'Item', 3 );
		expect( few ).toMatchObject( { scrolls: false, limited: false } );

		// Tab closes it and goes on to what follows, the next button.
		await page.keyboard.press( 'Tab' );
		await expect( button( 'Many' ) ).toBeFocused();
		await expect( button( 'Few' ) ).toHaveAttribute(
			'aria-expanded',
			'false'
		);

		// The Dropdown has a limit of its own, and keeps it when there is room.
		const pick = await walk(
			page,
			page.locator( 'main [role="combobox"]' ).first(),
			'Option',
			20
		);
		expect( pick ).toMatchObject( {
			scrolls: true,
			limited: height < 300,
		} );
	} );
}
