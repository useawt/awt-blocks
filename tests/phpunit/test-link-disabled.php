<?php
/**
 * A disabled Link has no address: out of the Tab order and goes nowhere, and
 * still a link to screen readers, as Carbon's React Link draws it. It used to
 * keep its href, so Tab reached it and Enter followed it.
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

/**
 * Checks the Link block's disabled output.
 */
class Test_Link_Disabled extends WP_UnitTestCase {

	/**
	 * Render a Link.
	 *
	 * @param array $attrs Block attributes.
	 * @return string The opening `<a>` tag and the rest of the output.
	 */
	private function link( array $attrs ): string {
		return do_blocks( '<!-- wp:awt/link ' . wp_json_encode( $attrs ) . ' /-->' );
	}

	/**
	 * Disabled: no href or target, role="link" and aria-disabled.
	 */
	public function test_disabled_link_has_no_address(): void {
		$html = $this->link(
			array(
				'text'     => 'Pricing',
				'href'     => 'https://example.com/pricing',
				'target'   => '_blank',
				'disabled' => true,
			)
		);
		preg_match( '/<a\b[^>]*>/', $html, $tag );
		$this->assertStringNotContainsString( 'href=', $tag[0] );
		$this->assertStringNotContainsString( 'target=', $tag[0] );
		$this->assertStringContainsString( 'role="link"', $tag[0] );
		$this->assertStringContainsString( 'aria-disabled="true"', $tag[0] );
		$this->assertStringContainsString( 'cds--link--disabled', $tag[0] );
		$this->assertStringNotContainsString( 'awt-new-tab-note', $html );
	}

	/**
	 * Not disabled: the address and target as before, no role.
	 */
	public function test_enabled_link_keeps_its_address(): void {
		$html = $this->link(
			array(
				'text'   => 'Pricing',
				'href'   => 'https://example.com/pricing',
				'target' => '_blank',
			)
		);
		preg_match( '/<a\b[^>]*>/', $html, $tag );
		$this->assertStringContainsString( 'href="https://example.com/pricing"', $tag[0] );
		$this->assertStringContainsString( 'target="_blank"', $tag[0] );
		$this->assertStringNotContainsString( 'role=', $tag[0] );
		$this->assertStringNotContainsString( 'aria-disabled', $tag[0] );
	}
}
