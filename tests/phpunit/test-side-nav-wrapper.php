<?php
/**
 * The side nav is one named navigation landmark, and two on a page do not
 * share an id.
 *
 * Its wrapper was an `<aside>`: an unnamed complementary landmark around the
 * named `<nav>`, so two side navs on a page (the Documentation header's and an
 * "On this page" menu) gave two identical landmarks, and both had
 * id="side-nav".
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

/**
 * Checks the side nav's wrapper and ids.
 */
class Test_Side_Nav_Wrapper extends WP_UnitTestCase {

	/**
	 * Render a side nav.
	 *
	 * @param array $attrs Block attributes.
	 * @return string HTML.
	 */
	private function side_nav( array $attrs ): string {
		return '<!-- wp:awt/side-nav ' . wp_json_encode( $attrs ) . ' --><!-- wp:awt/side-nav-link {"text":"A","href":"/a"} /--><!-- /wp:awt/side-nav -->';
	}

	/**
	 * The ids on the side navs' wrappers, in order.
	 *
	 * @param string $html Rendered HTML.
	 * @return string[] Ids.
	 */
	private function ids( string $html ): array {
		preg_match_all( '/<div\b[^>]*\bwp-block-awt-side-nav\b[^>]*>/', $html, $tags );
		return array_map(
			static function ( string $tag ): string {
				preg_match( '/\sid="([^"]*)"/', $tag, $m );
				return $m[1] ?? '';
			},
			$tags[0]
		);
	}

	/**
	 * No complementary landmark: a `<div>` around one named `<nav>`.
	 */
	public function test_wrapper_is_not_a_landmark(): void {
		$html = do_blocks( $this->side_nav( array( 'ariaLabel' => 'On this page' ) ) );
		$this->assertStringNotContainsString( '<aside', $html );
		$this->assertMatchesRegularExpression( '/^\s*<div\b[^>]*\bwp-block-awt-side-nav\b/', $html );
		$this->assertDoesNotMatchRegularExpression( '/^\s*<div\b[^>]*\saria-label=/', $html );
		$this->assertSame( 1, substr_count( $html, 'aria-label="On this page"' ) );
		$this->assertMatchesRegularExpression( '/<nav\b[^>]*\saria-label="On this page"/', $html );
	}

	/**
	 * Two side navs with the same id: the first keeps it, the second is
	 * numbered.
	 */
	public function test_repeated_id_is_numbered(): void {
		$html = do_blocks(
			$this->side_nav( array( 'id' => 'test-wrapper-nav' ) )
			. $this->side_nav( array( 'id' => 'test-wrapper-nav' ) )
		);
		$this->assertSame( array( 'test-wrapper-nav', 'test-wrapper-nav-2' ), $this->ids( $html ) );
	}

	/**
	 * Two side navs with the default id get different ids.
	 */
	public function test_default_ids_differ(): void {
		$ids = $this->ids( do_blocks( $this->side_nav( array( 'ariaLabel' => 'One' ) ) . $this->side_nav( array( 'ariaLabel' => 'Two' ) ) ) );
		$this->assertCount( 2, $ids );
		$this->assertNotSame( $ids[0], $ids[1] );
		foreach ( $ids as $id ) {
			$this->assertMatchesRegularExpression( '/^side-nav(-\d+)?$/', $id );
		}
	}

	/**
	 * An emptied name keeps the default, so the navigation has a name.
	 */
	public function test_emptied_name_keeps_default(): void {
		foreach ( array( '', '  ' ) as $name ) {
			$html = do_blocks( $this->side_nav( array( 'ariaLabel' => $name ) ) );
			$this->assertMatchesRegularExpression( '/<nav\b[^>]*\saria-label="Side navigation"/', $html );
		}
	}
}
