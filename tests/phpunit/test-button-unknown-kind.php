<?php
/**
 * A Button kind or size Carbon does not have renders as primary and large.
 *
 * A kind saved by another design system printed `cds--btn--start`, which has
 * no styles, so the button had none.
 *
 * @package AWT\Blocks
 */

/**
 * Checks the Button classes for a kind and size Carbon does not have.
 */
class Test_Button_Unknown_Kind extends WP_UnitTestCase {

	/**
	 * Renders a button with these attributes.
	 *
	 * @param array $attrs Block attributes.
	 * @return string Rendered HTML.
	 */
	private function render( array $attrs ): string {
		return do_blocks( '<!-- wp:awt/button ' . wp_json_encode( $attrs ) . ' /-->' );
	}

	/**
	 * Unknown kind and size draw as a primary, large button.
	 */
	public function test_unknown_kind_and_size() {
		$html = $this->render(
			array(
				'text' => 'Start now',
				'kind' => 'start',
				'size' => 'huge',
			)
		);
		$this->assertStringContainsString( 'cds--btn--primary', $html );
		$this->assertStringContainsString( 'cds--layout--size-lg', $html );
		$this->assertStringNotContainsString( 'cds--btn--start', $html );
		$this->assertStringNotContainsString( 'huge', $html );
	}

	/**
	 * A kind Carbon has is kept.
	 */
	public function test_known_kind_kept() {
		$html = $this->render(
			array(
				'text' => 'More',
				'kind' => 'tertiary',
				'size' => 'sm',
			)
		);
		$this->assertStringContainsString( 'cds--btn--tertiary', $html );
		$this->assertStringContainsString( 'cds--layout--size-sm', $html );
	}
}
