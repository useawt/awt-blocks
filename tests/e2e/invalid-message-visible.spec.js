/**
 * Every field's Invalid message shows on the page, in the error colour.
 *
 * Carbon shows a field's message only from the place its own markup puts it:
 * after a wrapper with `data-invalid` for most fields, inside
 * `__validation-msg` for a checkbox, and as the next sibling of the group for
 * radio buttons. The Checkbox and the Radio button group printed theirs
 * elsewhere, so it rendered with `display: none` while `aria-describedby`
 * still pointed at it (found 2026-12-22). Text input had the same problem
 * until 2026-08-07.
 *
 * The message is found the way a screen reader finds it, through the
 * field's `aria-describedby`, so what is heard and what is seen are checked
 * as one. Light and dark, because the colour is a theme token.
 */

const { test, expect } = require( './fixtures' );

const FIELDS = [
	[ 'awt/text-input', { label: 'Email', name: 'email' } ],
	[ 'awt/text-area', { label: 'Message', name: 'message' } ],
	[ 'awt/password-input', { label: 'Password', name: 'password' } ],
	[ 'awt/select', { label: 'Plan', name: 'plan' } ],
	[ 'awt/dropdown', { label: 'Region', name: 'region' } ],
	[ 'awt/checkbox', { label: 'I accept the terms', name: 'terms' } ],
];

const fieldBlocks = FIELDS.map(
	( [ block, attrs ] ) =>
		`<!-- wp:${ block } ${ JSON.stringify( {
			...attrs,
			invalid: true,
			invalidText: `Fix ${ attrs.label }`,
		} ) } /-->`
).join( '' );

const radioGroup = ( orientation ) =>
	`<!-- wp:awt/radio-button-group ${ JSON.stringify( {
		legend: `Contact ${ orientation }`,
		name: `contact-${ orientation }`,
		orientation,
		invalid: true,
		invalidText: `Fix Contact ${ orientation }`,
	} ) } --><!-- wp:awt/radio-button {"label":"Email","value":"email"} /--><!-- wp:awt/radio-button {"label":"Phone","value":"phone"} /--><!-- /wp:awt/radio-button-group -->`;

const CONTENT = `<!-- wp:awt/form {"ariaLabel":"Invalid messages"} -->${ fieldBlocks }${ radioGroup(
	'horizontal'
) }${ radioGroup( 'vertical' ) }<!-- /wp:awt/form -->`;

const EXPECTED = [
	...FIELDS.map( ( [ , attrs ] ) => `Fix ${ attrs.label }` ),
	'Fix Contact horizontal',
	'Fix Contact vertical',
];

for ( const scheme of [ 'light', 'dark' ] ) {
	test( `every Invalid message is visible, ${ scheme }`, async ( {
		page,
		requestUtils,
	} ) => {
		const created = await requestUtils.createPage( {
			title: `gate: invalid messages ${ scheme }`,
			content: CONTENT,
			status: 'publish',
		} );
		await page.emulateMedia( { colorScheme: scheme } );
		await page.goto( `/?page_id=${ created.id }` );

		// Each described element that is an error message, read through the
		// field's own aria-describedby.
		const messages = await page.evaluate( () => {
			const out = [];
			const form = document.querySelector( 'main form' );
			for ( const el of form.querySelectorAll( '[aria-describedby]' ) ) {
				for ( const id of el
					.getAttribute( 'aria-describedby' )
					.split( /\s+/ ) ) {
					const msg = document.getElementById( id );
					if (
						! msg?.classList.contains( 'cds--form-requirement' )
					) {
						continue;
					}
					const box = msg.getBoundingClientRect();
					const cs = getComputedStyle( msg );
					out.push( {
						text: msg.textContent.trim(),
						shown:
							cs.display !== 'none' &&
							cs.visibility !== 'hidden' &&
							box.width > 0 &&
							box.height > 0,
						color: cs.color,
					} );
				}
			}
			return out;
		} );

		expect( messages.map( ( m ) => m.text ).sort() ).toEqual(
			[ ...EXPECTED ].sort()
		);
		for ( const m of messages ) {
			expect( m.shown, `"${ m.text }" should be visible` ).toBe( true );
		}
		// One error colour for all of them: the Text input's, which Carbon
		// draws from its own rule.
		const textInputColor = messages.find(
			( m ) => m.text === 'Fix Email'
		).color;
		for ( const m of messages ) {
			expect( m.color, `"${ m.text }" colour` ).toBe( textInputColor );
		}
	} );
}
