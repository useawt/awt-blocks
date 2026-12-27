<?php
/**
 * Right-to-left sites: what a block prints for its direction. The rest is the
 * stylesheets' work (tests/e2e/right-to-left.spec.js).
 *
 * @package AWT\Blocks
 */

/**
 * Checks the markup that has a side.
 */
class Test_Right_To_Left extends WP_UnitTestCase {

	/**
	 * Back to left to right.
	 */
	public function tear_down(): void {
		$GLOBALS['wp_locale']->text_direction = 'ltr';
		parent::tear_down();
	}

	/**
	 * What a block prints in each direction.
	 *
	 * @param string $markup Block markup.
	 * @return string[] The HTML, left to right and right to left.
	 */
	private function both( string $markup ): array {
		$ltr                                  = do_blocks( $markup );
		$GLOBALS['wp_locale']->text_direction = 'rtl';
		return array( $ltr, do_blocks( $markup ) );
	}

	/**
	 * The "Copied" text opens over the code, whichever end the button is at.
	 */
	public function test_copied_opens_over_the_code(): void {
		list( $ltr, $rtl ) = $this->both( '<!-- wp:awt/code-snippet {"code":"npm install"} /-->' );
		$this->assertStringContainsString( 'cds--popover--left', $ltr );
		$this->assertStringContainsString( 'cds--popover--right', $rtl );
		$this->assertStringNotContainsString( 'cds--popover--left', $rtl );
	}

	/**
	 * The two scroll buttons of Tabs name and show the way they scroll.
	 */
	public function test_tabs_scroll_buttons_say_where_they_go(): void {
		$names = static function ( string $html ): array {
			preg_match_all( '/overflow-nav-button--(previous|next)[^>]*aria-label="([^"]+)"/', $html, $found );
			return array_combine( $found[1], $found[2] );
		};
		$tabs  = '<!-- wp:awt/tabs --><!-- wp:awt/tab {"label":"One"} /--><!-- /wp:awt/tabs -->';

		list( $ltr, $rtl ) = $this->both( $tabs );
		$this->assertSame(
			array(
				'previous' => 'Scroll tabs left',
				'next'     => 'Scroll tabs right',
			),
			$names( $ltr )
		);
		$this->assertSame(
			array(
				'previous' => 'Scroll tabs right',
				'next'     => 'Scroll tabs left',
			),
			$names( $rtl )
		);
	}
}
