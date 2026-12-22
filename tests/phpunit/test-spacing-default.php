<?php
/**
 * A block's default spacing step can come from the `awt_spacing_default`
 * filter. A saved step always wins.
 *
 * @package AWT\Blocks
 */

/**
 * Checks the spacing default filter.
 */
class Test_Spacing_Default extends WP_UnitTestCase {

	/**
	 * Answers '07' for Text input only.
	 *
	 * @param string $token Default step.
	 * @param string $name  Block name.
	 * @return string Step.
	 */
	public function seven_for_text_input( $token, $name ) {
		return $name === 'awt/text-input' ? '07' : $token;
	}

	/**
	 * Renders one block.
	 *
	 * @param string $name  Block name.
	 * @param array  $attrs Block attributes.
	 * @return string Rendered HTML.
	 */
	private function render( string $name, array $attrs ): string {
		return do_blocks( '<!-- wp:' . $name . ' ' . wp_json_encode( $attrs ) . ' /-->' );
	}

	/**
	 * Unsaved blocks take the filtered step; saved ones and other blocks keep theirs.
	 */
	public function test_filtered_default() {
		add_filter( 'awt_spacing_default', array( $this, 'seven_for_text_input' ), 10, 2 );
		$plain  = $this->render( 'awt/text-input', array( 'label' => 'Email' ) );
		$saved  = $this->render(
			'awt/text-input',
			array(
				'label'      => 'Email',
				'awtSpacing' => '03',
			)
		);
		$button = $this->render( 'awt/button', array( 'text' => 'Go' ) );
		remove_filter( 'awt_spacing_default', array( $this, 'seven_for_text_input' ), 10 );

		$this->assertStringContainsString( 'awt-spacing-07', $plain );
		$this->assertStringContainsString( 'awt-spacing-03', $saved );
		$this->assertStringNotContainsString( 'awt-spacing-07', $saved );
		$this->assertStringContainsString( 'awt-spacing-05', $button );
	}

	/**
	 * A step outside 01 to 13 falls back to the usual default.
	 */
	public function test_bad_step_falls_back() {
		$bad  = static fn() => 'huge';
		add_filter( 'awt_spacing_default', $bad );
		$html = $this->render( 'awt/text-input', array( 'label' => 'Email' ) );
		remove_filter( 'awt_spacing_default', $bad );

		$this->assertStringContainsString( 'awt-spacing-05', $html );
	}

	/**
	 * The filtered step is the attribute's registered default, which the editor reads.
	 */
	public function test_registered_default() {
		$seven = static fn( $token, $name ) => $name === 'awt/zz-spacing-check' ? '07' : $token;
		add_filter( 'awt_spacing_default', $seven, 10, 2 );
		$type  = register_block_type( 'awt/zz-spacing-check', array( 'category' => 'awt-content' ) );
		remove_filter( 'awt_spacing_default', $seven, 10 );
		unregister_block_type( 'awt/zz-spacing-check' );

		$this->assertSame( '07', $type->attributes['awtSpacing']['default'] );
	}
}
