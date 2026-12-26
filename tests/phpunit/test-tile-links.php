<?php
/**
 * A clickable tile with a link in it is a plain tile on the page.
 *
 * The tile would be an `<a>`, and an `<a>` cannot hold another: the browser
 * closes the outer one early and the tile falls apart. That goes for a link
 * with no address too, such as a disabled Link or a Button nobody gave one,
 * which the check used to miss (found 2026-12-26).
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

/**
 * Checks what a clickable tile becomes for what is inside it.
 */
class Test_Tile_Links extends WP_UnitTestCase {

	/**
	 * What can be in a tile, and whether the tile stays a link.
	 *
	 * @return array<string, array{0: string, 1: bool}>
	 */
	public static function contents(): array {
		$button = '<!-- wp:buttons --><div class="wp-block-buttons"><!-- wp:button --><div class="wp-block-button"><a class="wp-block-button__link wp-element-button"%s>B</a></div><!-- /wp:button --></div><!-- /wp:buttons -->';
		return array(
			'text'                      => array( '<!-- wp:paragraph --><p>An <abbr>abc</abbr>.</p><!-- /wp:paragraph -->', true ),
			'button that is no link'    => array( '<!-- wp:awt/button {"text":"B"} /-->', true ),
			'link in text'              => array( '<!-- wp:paragraph --><p>A <a href="/y">link</a>.</p><!-- /wp:paragraph -->', false ),
			'Link'                      => array( '<!-- wp:awt/link {"text":"L","href":"/y"} /-->', false ),
			'disabled Link'             => array( '<!-- wp:awt/link {"text":"L","href":"/y","disabled":true} /-->', false ),
			'Button with an address'    => array( sprintf( $button, ' href="/y"' ), false ),
			'Button without an address' => array( sprintf( $button, '' ), false ),
		);
	}

	/**
	 * The tile is a link only when nothing in it is one.
	 *
	 * @dataProvider contents
	 *
	 * @param string $content What is in the tile.
	 * @param bool   $is_link Whether the tile stays a link.
	 */
	public function test_tile_is_a_link_only_without_one_inside( string $content, bool $is_link ): void {
		$html = trim( do_blocks( '<!-- wp:awt/tile {"variant":"clickable","href":"/x"} -->' . $content . '<!-- /wp:awt/tile -->' ) );
		if ( $is_link ) {
			$this->assertMatchesRegularExpression( '/^<a\b[^>]*\bcds--tile--clickable\b[^>]*\bhref="\/x"/', $html );
			$this->assertSame( 1, preg_match_all( '/<a[\s>]/', $html ) );
			return;
		}
		$this->assertStringStartsWith( '<div', $html );
		$this->assertStringNotContainsString( 'cds--tile--clickable', $html );
		$this->assertStringNotContainsString( 'href="/x"', $html );
	}
}
