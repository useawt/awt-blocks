<?php
/**
 * Pagination with Total pages set and Current page 0 marks the page being
 * viewed, as the setting's label says. It used to mark page 1 on every page.
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

/**
 * Checks which page the Pagination block marks as current.
 */
class Test_Pagination_Current_Page extends WP_UnitTestCase {

	/**
	 * Clear the page query vars after each test.
	 */
	public function tear_down(): void {
		set_query_var( 'paged', 0 );
		set_query_var( 'page', 0 );
		parent::tear_down();
	}

	/**
	 * The page number the output marks with aria-current.
	 *
	 * @param array $attrs Block attributes.
	 * @return string The current page's hidden name, or '' when none.
	 */
	private function current( array $attrs ): string {
		$html = do_blocks( '<!-- wp:awt/pagination ' . wp_json_encode( $attrs ) . ' /-->' );
		return preg_match( '/aria-current="page"><span[^>]*>([^<]+)</', $html, $m ) ? $m[1] : '';
	}

	/**
	 * Current page 0: the page in the address, from `paged` or `page`.
	 */
	public function test_zero_follows_the_page_being_viewed(): void {
		$attrs = array(
			'totalPages'  => 5,
			'currentPage' => 0,
			'baseUrl'     => '/docs',
		);
		$this->assertSame( 'Page 1, current page', $this->current( $attrs ) );
		set_query_var( 'paged', 3 );
		$this->assertSame( 'Page 3, current page', $this->current( $attrs ) );
		set_query_var( 'paged', 0 );
		set_query_var( 'page', 4 );
		$this->assertSame( 'Page 4, current page', $this->current( $attrs ) );
		set_query_var( 'page', 9 );
		$this->assertSame( 'Page 5, current page', $this->current( $attrs ) );
	}

	/**
	 * A Current page that is set stays, whatever the address says.
	 */
	public function test_set_page_stays(): void {
		set_query_var( 'paged', 3 );
		$this->assertSame(
			'Page 2, current page',
			$this->current(
				array(
					'totalPages'  => 5,
					'currentPage' => 2,
					'baseUrl'     => '/docs',
				)
			)
		);
	}
}
