/**
 * A Content switcher's keys skip disabled segments, and a Content switcher or
 * Tabs inside a panel of another one keeps its own selection.
 *
 * The arrow keys, Home and End landed on a disabled segment, which cannot take
 * focus: it was selected and its panel shown while focus stayed on the segment
 * before. Tabs had the same fault (tabs-disabled-keyboard.spec.js).
 *
 * The outer block counted the inner one's segments or tabs as its own, so on
 * load the inner one was left with none selected and none in the Tab order.
 */

const { test, expect } = require( './fixtures' );

const KINDS = {
	'content-switcher': [ 'content-switcher-item', 'content-switcher-panel' ],
	tabs: [ 'tab', 'tab-panel' ],
};

const text = ( t ) =>
	`<!-- wp:paragraph --><p>${ t }</p><!-- /wp:paragraph -->`;

// One block: `items` is a list of [ label, content, disabled ].
const block = ( kind, ariaLabel, items ) => {
	const [ item, panel ] = KINDS[ kind ];
	return [
		`<!-- wp:awt/${ kind } {"ariaLabel":"${ ariaLabel }"} -->`,
		...items.map(
			( [ label, , disabled ] ) =>
				`<!-- wp:awt/${ item } ${ JSON.stringify( {
					label,
					disabled: !! disabled,
				} ) } /-->`
		),
		...items.map(
			( [ , content ] ) =>
				`<!-- wp:awt/${ panel } -->${ content }<!-- /wp:awt/${ panel } -->`
		),
		`<!-- /wp:awt/${ kind } -->`,
	].join( '\n' );
};

// What a tab list shows: its focused, selected and Tab-reachable items, and
// the panel each selected one controls.
const stateOf = ( list ) =>
	list.evaluate( ( el ) => {
		const doc = el.ownerDocument;
		const tabs = [ ...el.querySelectorAll( '[role="tab"]' ) ];
		const names = ( some ) => some.map( ( t ) => t.textContent.trim() );
		const selected = tabs.filter(
			( t ) => t.getAttribute( 'aria-selected' ) === 'true'
		);
		return {
			focused: names( tabs.filter( ( t ) => t === doc.activeElement ) ),
			selected: names( selected ),
			inTabOrder: names( tabs.filter( ( t ) => t.tabIndex === 0 ) ),
			panelShown: selected.map(
				( t ) =>
					! doc.getElementById( t.getAttribute( 'aria-controls' ) )
						.hidden
			),
		};
	} );

const at = ( label, focused = true ) => ( {
	focused: focused ? [ label ] : [],
	selected: [ label ],
	inTabOrder: [ label ],
	panelShown: [ true ],
} );

test( 'a Content switcher’s keys skip disabled segments', async ( {
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: content switcher, disabled segments',
		content: block( 'content-switcher', 'Views', [
			[ 'One', text( 'Panel one.' ) ],
			[ 'Two', text( 'Panel two.' ), true ],
			[ 'Three', text( 'Panel three.' ) ],
			[ 'Four', text( 'Panel four.' ), true ],
		] ),
		status: 'publish',
	} );
	await page.goto( `/?page_id=${ created.id }` );
	const list = page.getByRole( 'tablist', { name: 'Views' } );
	await expect.poll( () => stateOf( list ) ).toEqual( at( 'One', false ) );
	await list.getByRole( 'tab', { name: 'One' } ).focus();

	for ( const [ key, label ] of [
		[ 'ArrowRight', 'Three' ], // past Two
		[ 'ArrowRight', 'One' ], // past Four, wrapping
		[ 'ArrowLeft', 'Three' ], // wrapping, past Four
		[ 'ArrowLeft', 'One' ], // past Two
		[ 'End', 'Three' ],
		[ 'Home', 'One' ],
	] ) {
		await page.keyboard.press( key );
		expect( await stateOf( list ), `${ key } to ${ label }` ).toEqual(
			at( label )
		);
	}
} );

for ( const [ outer, inner ] of [
	[ 'content-switcher', 'content-switcher' ],
	[ 'tabs', 'tabs' ],
	[ 'tabs', 'content-switcher' ],
	[ 'content-switcher', 'tabs' ],
] ) {
	test( `${ inner } inside ${ outer } keeps its own selection`, async ( {
		page,
		requestUtils,
	} ) => {
		const created = await requestUtils.createPage( {
			title: `gate: ${ inner } inside ${ outer }`,
			content: block( outer, 'Outer', [
				[
					'Out A',
					block( inner, 'Inner', [
						[ 'In A', text( 'Inner one.' ) ],
						[ 'In B', text( 'Inner two.' ) ],
					] ),
				],
				[ 'Out B', text( 'Outer two.' ) ],
			] ),
			status: 'publish',
		} );
		await page.goto( `/?page_id=${ created.id }` );
		const outerList = page.getByRole( 'tablist', { name: 'Outer' } );
		const innerList = page.locator(
			'[role="tablist"][aria-label="Inner"]'
		);
		const tab = ( list, name ) => list.getByRole( 'tab', { name } );

		await expect
			.poll( () => stateOf( outerList ) )
			.toEqual( at( 'Out A', false ) );
		expect( await stateOf( innerList ) ).toEqual( at( 'In A', false ) );

		// The inner one works on its own.
		await tab( innerList, 'In A' ).focus();
		await page.keyboard.press( 'ArrowRight' );
		expect( await stateOf( innerList ) ).toEqual( at( 'In B' ) );
		await expect( page.getByText( 'Inner two.' ) ).toBeVisible();
		expect( await stateOf( outerList ) ).toEqual( at( 'Out A', false ) );

		// And keeps its choice while the outer one is switched and back.
		await tab( outerList, 'Out A' ).focus();
		await page.keyboard.press( 'ArrowRight' );
		expect( await stateOf( outerList ) ).toEqual( at( 'Out B' ) );
		await expect( page.getByText( 'Outer two.' ) ).toBeVisible();
		await page.keyboard.press( 'ArrowRight' );
		expect( await stateOf( outerList ) ).toEqual( at( 'Out A' ) );
		expect( await stateOf( innerList ) ).toEqual( at( 'In B', false ) );
	} );
}
