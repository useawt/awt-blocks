<?php
/**
 * The Form's Legend prints at its Legend heading level. It was always an h2,
 * so under a section with its own h2 the form's title sat at the same level.
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

/**
 * Checks the Form title's heading level.
 */
class Test_Form_Heading_Level extends WP_UnitTestCase {

	/**
	 * Render a Form.
	 *
	 * @param array $attrs Block attributes.
	 * @return string The rendered form.
	 */
	private function form( array $attrs ): string {
		return do_blocks( '<!-- wp:awt/form ' . wp_json_encode( $attrs ) . ' --><!-- wp:paragraph --><p>Fields</p><!-- /wp:paragraph --><!-- /wp:awt/form -->' );
	}

	/**
	 * The level set, or h2 by default and for anything it does not know.
	 */
	public function test_legend_takes_its_heading_level(): void {
		$this->assertStringContainsString(
			'<h3 class="cds--form__title">Contact us</h3>',
			$this->form(
				array(
					'legend' => 'Contact us',
					'level'  => '3',
				)
			)
		);
		$this->assertStringContainsString(
			'<h6 class="cds--form__title">Contact us</h6>',
			$this->form(
				array(
					'legend' => 'Contact us',
					'level'  => '6',
				)
			)
		);
		$this->assertStringContainsString( '<h2 class="cds--form__title">Contact us</h2>', $this->form( array( 'legend' => 'Contact us' ) ) );
		$this->assertStringContainsString(
			'<h2 class="cds--form__title">Contact us</h2>',
			$this->form(
				array(
					'legend' => 'Contact us',
					'level'  => '1',
				)
			)
		);
		$this->assertStringContainsString(
			'<h2 class="cds--form__title">Contact us</h2>',
			$this->form(
				array(
					'legend' => 'Contact us',
					'level'  => 'x',
				)
			)
		);
	}

	/**
	 * No Legend, no heading.
	 */
	public function test_no_legend_no_heading(): void {
		$this->assertDoesNotMatchRegularExpression( '/<h[1-6]/', $this->form( array( 'level' => '3' ) ) );
	}
}
