<?php
/**
 * A link that opens a new tab says so, and an empty Header navigation
 * renders nothing.
 *
 * Both found on awtpremium.com, 2026-09-29: a "See AWT free" button opening
 * useawt.com in a new tab gave a screen reader no warning, and a Header
 * navigation with every item removed still printed a "Primary" landmark and,
 * on small screens, an "Open menu" button over an empty list.
 *
 * @package AWT\Blocks
 */

/**
 * Checks the new-tab note and the empty navigation.
 */
class Test_New_Tab_Note extends WP_UnitTestCase {

	const NOTE = '(opens in a new tab)';

	/**
	 * Every block that can open its link in a new tab.
	 *
	 * @return array[] Data-provider shape: [ block markup ].
	 */
	public function new_tab_blocks(): array {
		return array(
			'button'      => array( '<!-- wp:awt/button {"text":"Go","href":"/x","target":"_blank"} /-->' ),
			'link'        => array( '<!-- wp:awt/link {"text":"Go","href":"/x","target":"_blank"} /-->' ),
			'footer link' => array( '<!-- wp:awt/footer-link {"text":"Go","href":"/x","external":true} /-->' ),
			'tag'         => array( '<!-- wp:awt/tag {"text":"Go","href":"/x","target":"_blank"} /-->' ),
			'testimonial' => array( '<!-- wp:awt/testimonial {"quote":"Q","authorName":"A","href":"/x","linkText":"Go","target":"_blank"} /-->' ),
		);
	}

	/**
	 * The note is inside the link, hidden visually, and there once.
	 *
	 * @dataProvider new_tab_blocks
	 *
	 * @param string $markup Block markup.
	 */
	public function test_new_tab_link_carries_the_note_once( string $markup ) {
		$html = do_blocks( $markup );
		$this->assertMatchesRegularExpression( '/<a\b[^>]*target="_blank"[^>]*>.*<span class="cds--visually-hidden awt-new-tab-note"> \(opens in a new tab\)<\/span><\/a>/s', $html );
		$this->assertSame( 1, substr_count( $html, self::NOTE ) );
	}

	/**
	 * A Modal's primary link gets the note once. It is not a leaf block, so an
	 * author's own link in its content is left alone, and a block in there
	 * that adds the note itself does not get a second one.
	 */
	public function test_modal_primary_link() {
		$html = do_blocks(
			'<!-- wp:awt/modal {"id":"m","heading":"H","primaryAction":"Go","primaryHref":"/x","primaryTarget":"_blank"} -->'
			. '<!-- wp:paragraph --><p><a href="/own" target="_blank">Own</a></p><!-- /wp:paragraph -->'
			. '<!-- wp:awt/link {"text":"Block","href":"/y","target":"_blank"} /-->'
			. '<!-- /wp:awt/modal -->'
		);
		$this->assertMatchesRegularExpression( '#<a class="[^"]*cds--modal-primary-button"[^>]*target="_blank"[^>]*>Go<span class="cds--visually-hidden awt-new-tab-note"> \(opens in a new tab\)</span></a>#', $html );
		$this->assertStringContainsString( '<a href="/own" target="_blank">Own</a>', $html );
		$this->assertSame( 2, substr_count( $html, self::NOTE ) );
		$same_tab = do_blocks( '<!-- wp:awt/modal {"id":"m","heading":"H","primaryAction":"Go","primaryHref":"/x"} --><!-- /wp:awt/modal -->' );
		$this->assertStringNotContainsString( self::NOTE, $same_tab );
	}

	/**
	 * A Data table renders through the same filter: links in header and body
	 * cells that open a new tab get the note once; a title stays; a same-tab
	 * link gets none.
	 */
	public function test_data_table_cell_links() {
		$html = render_block(
			array(
				'blockName'    => 'awt/data-table',
				'attrs'        => array(
					'sortable' => false,
					'headers'  => array(
						array(
							'key'  => 'site',
							'text' => '<a href="/about" target="_blank" rel="noopener noreferrer">Site</a>',
						),
						array(
							'key'  => 'note',
							'text' => 'Note',
						),
					),
					'rows'     => array(
						array(
							'site' => '<a href="https://example.com/" target="_blank" rel="noopener noreferrer" title="Example home">example.com</a>',
							'note' => '<a href="/same">Same tab</a>',
						),
					),
				),
				'innerBlocks'  => array(),
				'innerHTML'    => '',
				'innerContent' => array(),
			)
		);
		$this->assertSame( 2, substr_count( $html, self::NOTE ), 'one note in the header link, one in the body link' );
		$this->assertMatchesRegularExpression( '/<th\b[^>]*>.*<a href="\/about"[^>]*target="_blank"[^>]*>Site<span class="cds--visually-hidden awt-new-tab-note"> \(opens in a new tab\)<\/span><\/a>/s', $html );
		$this->assertMatchesRegularExpression( '/<td\b[^>]*><a href="https:\/\/example.com\/"[^>]*target="_blank"[^>]*title="Example home"[^>]*>example.com<span class="cds--visually-hidden awt-new-tab-note"> \(opens in a new tab\)<\/span><\/a><\/td>/s', $html );
		$this->assertStringContainsString( '<a href="/same">Same tab</a>', $html );
		$this->assertSame( 2, substr_count( \AWT\Blocks\NewTabNote\add_note( $html ), self::NOTE ), 'not added twice' );
	}

	/**
	 * A block nested in another AWT block is not announced twice.
	 */
	public function test_nested_block_is_announced_once() {
		$html = do_blocks( '<!-- wp:awt/section --><!-- wp:awt/button {"text":"Go","href":"/x","target":"_blank"} /--><!-- /wp:awt/section -->' );
		$this->assertSame( 1, substr_count( $html, self::NOTE ) );
	}

	/**
	 * A link that opens in the same tab gets no note.
	 */
	public function test_same_tab_link_has_no_note() {
		$html = do_blocks( '<!-- wp:awt/button {"text":"Go","href":"/x"} /--><!-- wp:awt/link {"text":"Go","href":"/x"} /--><!-- wp:awt/footer-link {"text":"Go","href":"/x"} /-->' );
		$this->assertStringNotContainsString( self::NOTE, $html );
	}

	/**
	 * With an aria-label, the note joins the label, since hidden text would
	 * not reach the accessible name.
	 */
	public function test_aria_label_gains_the_note() {
		$html = do_blocks( '<!-- wp:awt/button {"href":"/x","target":"_blank","iconName":"launch","ariaLabel":"Open the demo"} /-->' );
		$this->assertStringContainsString( 'aria-label="Open the demo ' . self::NOTE . '"', $html );
		$this->assertStringNotContainsString( 'awt-new-tab-note', $html );
		$this->assertSame( 1, substr_count( $html, self::NOTE ) );
	}

	/**
	 * A link named by aria-labelledby is left as it is.
	 */
	public function test_aria_labelledby_is_left_alone() {
		$html = do_blocks( '<!-- wp:awt/button {"text":"Go","href":"/x","target":"_blank","ariaLabelledby":"elsewhere"} /-->' );
		$this->assertStringNotContainsString( self::NOTE, $html );
	}

	/**
	 * A Header navigation with no items prints nothing at all.
	 */
	public function test_empty_header_nav_renders_nothing() {
		$this->assertSame( '', trim( do_blocks( '<!-- wp:awt/header-nav /-->' ) ) );
		$this->assertSame( '', trim( do_blocks( '<!-- wp:awt/header-nav --><!-- /wp:awt/header-nav -->' ) ) );
	}

	/**
	 * A Header navigation with an item still prints the landmark and the
	 * small-screen menu button.
	 */
	public function test_header_nav_with_an_item_renders() {
		$html = do_blocks( '<!-- wp:awt/header-nav --><!-- wp:awt/header-nav-item {"text":"Docs","href":"/docs"} /--><!-- /wp:awt/header-nav -->' );
		$this->assertStringContainsString( '<nav ', $html );
		$this->assertStringContainsString( 'aria-label="Open menu"', $html );
		$this->assertStringContainsString( '>Docs<', $html );
	}
}
