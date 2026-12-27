<?php
/**
 * A notification takes the Role chosen in the Accessibility panel.
 *
 * The panel offered three and none did anything: a role the block prints is
 * never replaced afterwards, and this block always prints one (reported by the
 * AWT Premium session, 2026-12-27).
 *
 * @package AWT\Blocks
 */

/**
 * Checks the role and how it is announced.
 */
class Test_Notification_Role extends WP_UnitTestCase {

	/**
	 * Choices, by kind, and what the page has.
	 *
	 * @return array[] [ kind, chosen role or null, role, aria-live or null ].
	 */
	public function roles(): array {
		return array(
			'nothing chosen, info'  => array( 'info', null, 'status', 'polite' ),
			'nothing chosen, error' => array( 'error', null, 'alert', 'assertive' ),
			'empty, error'          => array( 'error', '', 'alert', 'assertive' ),
			'error as a status'     => array( 'error', 'status', 'status', 'polite' ),
			'warning as an alert'   => array( 'warning', 'alert', 'alert', 'assertive' ),
			'info as a note'        => array( 'info', 'note', 'note', null ),
			'error as a note'       => array( 'error', 'note', 'note', null ),
			'one not offered'       => array( 'error', 'region', 'alert', 'assertive' ),
		);
	}

	/**
	 * The role and aria-live go together, on both variants.
	 *
	 * @dataProvider roles
	 *
	 * @param string      $kind   The Kind setting.
	 * @param string|null $chosen The Role setting.
	 * @param string      $role   Expected role.
	 * @param string|null $live   Expected aria-live, null for none.
	 */
	public function test_role( string $kind, ?string $chosen, string $role, ?string $live ) {
		foreach ( array( 'inline', 'toast' ) as $variant ) {
			$attrs = array(
				'title'   => 'Connection lost',
				'kind'    => $kind,
				'variant' => $variant,
			);
			if ( $chosen !== null ) {
				$attrs['awtRole'] = $chosen;
			}
			$tag = new WP_HTML_Tag_Processor( do_blocks( '<!-- wp:awt/notification ' . wp_json_encode( $attrs ) . ' /-->' ) );
			$tag->next_tag();
			$this->assertSame( $role, $tag->get_attribute( 'role' ), $variant );
			$this->assertSame( $live, $tag->get_attribute( 'aria-live' ), $variant );
		}
	}
}
