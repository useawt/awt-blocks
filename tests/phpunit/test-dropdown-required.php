<?php
/**
 * A required Dropdown says so to screen readers.
 *
 * @package AWT\Blocks
 */

/**
 * Checks the Dropdown's required state.
 */
class Test_Dropdown_Required extends WP_UnitTestCase {

	/**
	 * Renders a dropdown with these attributes.
	 *
	 * @param array $attrs Block attributes.
	 * @return string Rendered HTML.
	 */
	private function render( array $attrs ): string {
		return do_blocks( '<!-- wp:awt/dropdown ' . wp_json_encode( $attrs ) . ' /-->' );
	}

	/**
	 * Required puts aria-required on the combobox, and only there.
	 */
	public function test_required_combobox() {
		$html = $this->render(
			array(
				'label'    => 'Plan',
				'required' => true,
			)
		);
		$this->assertMatchesRegularExpression( '#<button[^>]*role="combobox"[^>]*aria-required="true"#s', $html );
		$this->assertSame( 1, substr_count( $html, 'aria-required' ) );
	}

	/**
	 * A dropdown that is not required carries no required state.
	 */
	public function test_not_required_by_default() {
		$html = $this->render( array( 'label' => 'Plan' ) );
		$this->assertStringNotContainsString( 'aria-required', $html );
	}
}
