<?php
/**
 * Test site only: `?awt_test_button_color=1` shows a page as on a site whose
 * owner picked a button color in Styles, and `?awt_test_button_color=hover`
 * with a hover color as well.
 * `npm run env:prepare-tests` copies this into the test site.
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

// phpcs:disable WordPress.Security.NonceVerification.Recommended -- a display switch of the test site; it changes nothing stored.
if ( isset( $_GET['awt_test_button_color'] ) ) {
	$awt_with_hover = 'hover' === $_GET['awt_test_button_color'];
	add_filter(
		'wp_theme_json_data_user',
		static function ( $data ) use ( $awt_with_hover ) {
			$button = array( 'color' => array( 'background' => '#7b2d8e' ) );
			if ( $awt_with_hover ) {
				$button[':hover'] = array( 'color' => array( 'background' => '#0b6e4f' ) );
			}
			return $data->update_with(
				array(
					'version' => 3,
					'styles'  => array( 'elements' => array( 'button' => $button ) ),
				)
			);
		}
	);
}
// phpcs:enable
