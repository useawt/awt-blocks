/**
 * An emptied label setting falls back to the block's own word, translated, or
 * to the default other code registered the block with.
 */

let mockRegistered;
jest.mock(
	'@wordpress/blocks',
	() => ( { getBlockType: () => mockRegistered } ),
	{ virtual: true }
);

const defaultLabel = require( './default-label' ).default;

const metadata = {
	name: 'awt/code-snippet',
	attributes: { copyLabel: { type: 'string', default: 'Copy' } },
};
const registered = ( value ) => ( {
	attributes: { copyLabel: { type: 'string', default: value } },
} );

describe( 'defaultLabel', () => {
	it( 'is the translated word when the block keeps its own default', () => {
		mockRegistered = registered( 'Copy' );
		expect( defaultLabel( metadata, 'copyLabel', 'Kopieren' ) ).toBe(
			'Kopieren'
		);
	} );

	it( 'is the registered default when other code set another one', () => {
		mockRegistered = registered( 'Copy code' );
		expect( defaultLabel( metadata, 'copyLabel', 'Kopieren' ) ).toBe(
			'Copy code'
		);
	} );

	it( 'is the translated word when there is no registered default', () => {
		for ( const type of [ undefined, {}, registered( '' ) ] ) {
			mockRegistered = type;
			expect( defaultLabel( metadata, 'copyLabel', 'Kopieren' ) ).toBe(
				'Kopieren'
			);
		}
	} );
} );
