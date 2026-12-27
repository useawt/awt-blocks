<?php
/**
 * Test site only: `?awt_test_custom_css=1` shows a page, or the editor, as on a
 * site whose Custom CSS sets a color for the light themes and none for the dark
 * ones. `npm run env:prepare-tests` copies this into the test site.
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- a display switch of the test site; it changes nothing stored.
if ( isset( $_GET['awt_test_custom_css'] ) ) {
	add_filter(
		'awt_custom_css',
		static function (): string {
			// The semicolon inside the address is what font addresses have.
			return '/* Fonts */
@import url("data:text/css;charset=utf-8,:root%7B--awt-test-imported:yes%7D");
.cds--white,
.cds--g10 { --cds-layer-01: #fff3e0; }
.awt-test-plain { letter-spacing: 2px; }';
		}
	);
}
