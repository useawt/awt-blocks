<?php
/**
 * A Menu button item with a link is a link.
 *
 * It was a button the page script sent to the address, so it could not be
 * opened in a new tab and its address could not be read or copied.
 *
 * @package AWT\Blocks
 */

/**
 * Checks what each kind of item prints.
 */
class Test_Menu_Button_Links extends WP_UnitTestCase {

	/**
	 * The one item of a menu, as printed.
	 *
	 * @param array $item The item's settings, besides its label.
	 * @return WP_HTML_Tag_Processor At the element with the menuitem role.
	 */
	private function item( array $item ): WP_HTML_Tag_Processor {
		$attrs = array(
			'label' => 'Go to',
			'items' => array( $item + array( 'label' => 'Guides' ) ),
		);
		$p     = new WP_HTML_Tag_Processor( do_blocks( '<!-- wp:awt/menu-button ' . serialize_block_attributes( $attrs ) . ' /-->' ) );
		while ( $p->next_tag() ) {
			if ( 'menuitem' === $p->get_attribute( 'role' ) ) {
				break;
			}
		}
		return $p;
	}

	/**
	 * With a link: a link, with the value and the action both kinds have.
	 */
	public function test_item_with_a_link() {
		$p = $this->item(
			array(
				'link'  => '/guides?a=1&b=2',
				'value' => 'guides',
			)
		);
		$this->assertSame( 'A', $p->get_tag() );
		$this->assertSame( '/guides?a=1&b=2', $p->get_attribute( 'href' ) );
		$this->assertNull( $p->get_attribute( 'type' ) );
		$this->assertSame( 'guides', $p->get_attribute( 'data-value' ) );
		$this->assertSame( 'actions.selectItem', $p->get_attribute( 'data-wp-on--click' ) );
		$this->assertSame( '-1', $p->get_attribute( 'tabindex' ) );
	}

	/**
	 * No link, a disabled item, or an address that is not allowed: a button.
	 */
	public function test_items_that_go_nowhere() {
		$items = array(
			'no link'  => array( 'value' => 'print' ),
			'disabled' => array(
				'link'     => '/closed',
				'disabled' => true,
			),
			'unsafe'   => array( 'link' => 'javascript:alert(1)' ),
		);
		foreach ( $items as $name => $item ) {
			$p = $this->item( $item );
			$this->assertSame( 'BUTTON', $p->get_tag(), $name );
			$this->assertSame( 'button', $p->get_attribute( 'type' ), $name );
			$this->assertNull( $p->get_attribute( 'href' ), $name );
		}
		$disabled = $this->item( $items['disabled'] );
		$this->assertSame( 'true', $disabled->get_attribute( 'aria-disabled' ) );
		$this->assertNull( $disabled->get_attribute( 'data-wp-on--click' ) );
	}
}
