/**
 * The Toggletip editor and the Accessibility panel name the info button as
 * the page does (Test_Button_Names_Say_What).
 */

jest.mock(
	'@wordpress/i18n',
	() => ( {
		__: ( text ) => text,
		sprintf: ( text, value ) => text.replace( '%s', value ),
	} ),
	{ virtual: true }
);

const buttonName = require( './button-name' ).default;

describe( 'buttonName', () => {
	it.each( [
		[
			'More information',
			'Storage limits',
			'More information: Storage limits',
		],
		[ '', 'Storage limits', 'More information: Storage limits' ],
		[
			' ',
			'<b>Terms</b> &amp; limits',
			'More information: Terms & limits',
		],
		[ 'About storage limits', 'Storage limits', 'About storage limits' ],
		[ 'More information', '', 'More information' ],
		[ undefined, undefined, 'More information' ],
	] )( 'named %j with label %j is %j', ( ariaLabel, label, expected ) => {
		expect( buttonName( ariaLabel, label ) ).toBe( expected );
	} );
} );
