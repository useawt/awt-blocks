<?php
/**
 * Test site only: `?awt_test_rtl=1` shows a page, or the editor, from right to
 * left, as WordPress does on an Arabic or Hebrew site, with the words left in
 * English. `npm run env:prepare-tests` copies this into the test site.
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- a display switch of the test site; it changes nothing stored.
if ( isset( $_GET['awt_test_rtl'] ) ) {
	// WP_Locale reads this global when WordPress starts, after this file.
	// phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- the way core provides to set the direction.
	$GLOBALS['text_direction'] = 'rtl';
}
