<?php
/**
 * Tiles people pick: each Tile group is a choice of its own, a tile with only a
 * picture has a name, and its spacing is on the tile.
 *
 * All reported 2026-12-26. A new Tile group always has the same group name, so
 * two on a page were one choice; Chrome leaves a `<figure>` out of a name; and
 * the spacing class went on the hidden radio button in front of the tile.
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

/**
 * Checks Tile group names, picture names and spacing.
 */
class Test_Tile_Groups extends WP_UnitTestCase {

	/**
	 * A Tile group of two tiles.
	 *
	 * @param string $name Group name.
	 * @return string Block markup.
	 */
	private function group( string $name = 'tile-choice' ): string {
		$tile = '<!-- wp:awt/tile {"variant":"selectable","groupName":"' . $name . '"} --><!-- wp:paragraph --><p>x</p><!-- /wp:paragraph --><!-- /wp:awt/tile -->';
		return '<!-- wp:awt/tile-group -->' . $tile . $tile . '<!-- /wp:awt/tile-group -->';
	}

	/**
	 * A form around some blocks.
	 *
	 * @param string $content Block markup.
	 * @return string Block markup.
	 */
	private function form( string $content ): string {
		return '<!-- wp:awt/form -->' . $content . '<!-- /wp:awt/form -->';
	}

	/**
	 * The names of the radio buttons, one per group of two.
	 *
	 * @param string $blocks Block markup.
	 * @return string[] Names.
	 */
	private function names( string $blocks ): array {
		preg_match_all( '/<input\b[^>]*\bname="([^"]*)"/', do_blocks( $blocks ), $m );
		$names = array();
		foreach ( array_chunk( $m[1], 2 ) as $pair ) {
			$this->assertSame( $pair[0], $pair[1], 'The tiles of one group share a name.' );
			$names[] = $pair[0];
		}
		return $names;
	}

	/**
	 * Outside a form, and inside one, a repeated name gets a number.
	 */
	public function test_repeated_group_name_is_numbered(): void {
		$two = $this->group() . $this->group();
		$this->assertSame( array( 'tile-choice', 'tile-choice-2' ), $this->names( $two ) );
		wp_cache_flush();
		$this->assertSame( array( 'tile-choice', 'tile-choice-2' ), $this->names( $this->form( $two ) ) );
		wp_cache_flush();
		$this->assertSame(
			array( 'a', 'a-2', 'b', 'a-2-2', 'a-3' ),
			$this->names( $this->group( 'a' ) . $this->group( 'a' ) . $this->group( 'b' ) . $this->group( 'a-2' ) . $this->group( 'a' ) )
		);
	}

	/**
	 * A form sends the name, so each form keeps what its author typed: twice on
	 * a page, rendered twice, or after a group outside it.
	 */
	public function test_each_form_keeps_its_own_names(): void {
		$form = $this->form( $this->group( 'size' ) );
		$this->assertSame( array( 'size', 'size', 'size' ), $this->names( $this->group( 'size' ) . $form . $form ) );
		$this->assertSame( array( 'size' ), $this->names( $form ) );
		// Out of the form again: compared with the first one on the page.
		$this->assertSame( array( 'size-2' ), $this->names( $this->group( 'size' ) ) );
	}

	/**
	 * A form that other code prints in its place does not count as open.
	 */
	public function test_replaced_form_is_not_left_open(): void {
		$replace = static fn( $printed, $block ) => 'awt/form' === $block['blockName'] ? '<p>Closed.</p>' : $printed;
		add_filter( 'pre_render_block', $replace, 10, 2 );
		do_blocks( $this->form( $this->group( 'size' ) ) );
		remove_filter( 'pre_render_block', $replace, 10 );
		$this->assertSame( 0, \AWT\Blocks\TileGroups\current_form() );
	}

	/**
	 * What a tile holds, and the name it gets for it.
	 *
	 * @return array<string, array{0: string, 1: string}>
	 */
	public static function pictures(): array {
		$image = '<!-- wp:image --><figure class="wp-block-image"><img src="/a.png" alt="%s"/>%s</figure><!-- /wp:image -->';
		$text  = '<!-- wp:paragraph --><p>Visit us</p><!-- /wp:paragraph -->';
		return array(
			'a picture'                => array( sprintf( $image, 'Our office', '' ), 'Our office' ),
			'a picture with a caption' => array( sprintf( $image, 'Our &quot;big&quot; office', '<figcaption class="wp-element-caption">Built <em>1990</em></figcaption>' ), 'Our &quot;big&quot; office Built 1990' ),
			'two pictures'             => array( sprintf( $image, 'One', '' ) . sprintf( $image, 'Two', '' ), 'One Two' ),
			'a picture and words'      => array( sprintf( $image, 'Our office', '' ) . $text, '' ),
			'words'                    => array( $text, '' ),
			'a picture with no alt'    => array( sprintf( $image, '', '' ), '' ),
			'a picture in no figure'   => array( '<!-- wp:html --><img src="/a.png" alt="Bare"><!-- /wp:html -->', '' ),
			'nothing'                  => array( '', '' ),
		);
	}

	/**
	 * The name goes on what people reach: the link, the checkbox tile or the
	 * radio button.
	 *
	 * @dataProvider pictures
	 *
	 * @param string $content What the tile holds.
	 * @param string $name    The name it needs, escaped; '' for none.
	 */
	public function test_tile_with_only_a_picture_is_named( string $content, string $name ): void {
		foreach ( array(
			'{"variant":"clickable","href":"/x"}'      => '/^<a\b[^>]*>/',
			'{"variant":"selectable"}'                 => '/^<div\b[^>]*role="checkbox"[^>]*>/',
			'{"variant":"selectable","groupName":"g"}' => '/^<input\b[^>]*>/',
		) as $attrs => $target ) {
			$html = trim( do_blocks( '<!-- wp:awt/tile ' . $attrs . ' -->' . $content . '<!-- /wp:awt/tile -->' ) );
			$this->assertSame( 1, preg_match( $target, $html, $m ), $html );
			if ( '' === $name ) {
				$this->assertStringNotContainsString( 'aria-label', $html );
			} else {
				$this->assertStringContainsString( ' aria-label="' . $name . '"', $m[0] );
				$this->assertSame( 1, substr_count( $html, 'aria-label' ) );
			}
		}
	}

	/**
	 * The author's own accessible name wins.
	 */
	public function test_own_name_replaces_the_picture_name(): void {
		$html = do_blocks( '<!-- wp:awt/tile {"variant":"clickable","href":"/x","ariaLabel":"Contact"} --><!-- wp:image --><figure class="wp-block-image"><img src="/a.png" alt="Our office"/></figure><!-- /wp:image --><!-- /wp:awt/tile -->' );
		$this->assertStringContainsString( 'aria-label="Contact"', $html );
		$this->assertStringNotContainsString( 'aria-label="Our office"', $html );
	}

	/**
	 * Spacing is on the label, which is the tile, not on the hidden button.
	 */
	public function test_spacing_is_on_the_tile(): void {
		$html = do_blocks( '<!-- wp:awt/tile {"variant":"selectable","groupName":"g","awtSpacing":"09"} --><!-- wp:paragraph --><p>x</p><!-- /wp:paragraph --><!-- /wp:awt/tile -->' );
		$this->assertMatchesRegularExpression( '/<label\b[^>]*\bawt-spacing-09\b/', $html );
		$this->assertDoesNotMatchRegularExpression( '/<input\b[^>]*\bawt-spacing/', $html );
	}

	/**
	 * A clickable tile with no address, or with text for one, is plain.
	 */
	public function test_no_address_is_a_plain_tile(): void {
		foreach ( array( '', ',"href":"see the page"' ) as $href ) {
			$html = trim( do_blocks( '<!-- wp:awt/tile {"variant":"clickable"' . $href . '} --><!-- wp:paragraph --><p>x</p><!-- /wp:paragraph --><!-- /wp:awt/tile -->' ) );
			$this->assertStringStartsWith( '<div class="cds--tile wp-block-awt-tile', $html );
		}
	}
}
