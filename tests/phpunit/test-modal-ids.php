<?php
/**
 * A Modal ID typed as words still names its dialog.
 *
 * `aria-labelledby` and `aria-controls` hold lists of IDs with spaces between
 * them, so "My first modal" was read as three that are not on the page.
 *
 * @package AWT\Blocks
 */

/**
 * Checks the IDs a Modal and its opener print.
 */
class Test_Modal_Ids extends WP_UnitTestCase {

	/**
	 * The heading's ID has no spaces and is the one the dialog points at; the
	 * modal's own stays as typed, which its opener asks for.
	 */
	public function test_id_with_spaces() {
		$modal = do_blocks( '<!-- wp:awt/modal {"id":"My first  modal","heading":"Hello"} --><!-- /wp:awt/modal -->' );
		$this->assertStringContainsString( ' id="My first  modal"', $modal );
		$this->assertStringContainsString( 'aria-labelledby="My-first-modal-heading"', $modal );
		$this->assertMatchesRegularExpression( '#<h2 [^>]*id="My-first-modal-heading">Hello</h2>#', $modal );

		$opener = do_blocks( '<!-- wp:awt/modal-opener {"text":"Open","modalId":"My first  modal"} /-->' );
		$this->assertStringContainsString( 'data-modal-id="My first  modal"', $opener );
		$this->assertStringNotContainsString( 'aria-controls', $opener );
	}

	/**
	 * Without spaces nothing changes.
	 */
	public function test_id_without_spaces() {
		$modal = do_blocks( '<!-- wp:awt/modal {"id":"demo","heading":"Hello"} --><!-- /wp:awt/modal -->' );
		$this->assertStringContainsString( 'aria-labelledby="demo-heading"', $modal );
		$opener = do_blocks( '<!-- wp:awt/modal-opener {"text":"Open","modalId":"demo"} /-->' );
		$this->assertStringContainsString( 'aria-controls="demo" data-modal-id="demo"', $opener );
	}
}
