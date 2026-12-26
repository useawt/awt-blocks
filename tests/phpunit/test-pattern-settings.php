<?php
/**
 * The theme's patterns use settings the blocks have.
 *
 * A setting under a wrong name does nothing and nobody is told. The three
 * cards of "AWT page: Documentation index" were meant to be links and had
 * `"clickable":true`, which Tile never had, so they went nowhere (reported
 * 2026-12-26).
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

/**
 * Checks every AWT block in the theme's patterns, templates and header presets.
 */
class Test_Pattern_Settings extends WP_UnitTestCase {

	/**
	 * The files that hold block markup.
	 *
	 * @return array<string, array{0: string}> Name => [ path ].
	 */
	public static function files(): array {
		$theme = dirname( __DIR__, 4 ) . '/themes/awt';
		$files = array();
		foreach ( array( '/patterns/*.php', '/templates/*.html', '/parts/*.html', '/inc/design-system/carbon.php' ) as $pattern ) {
			foreach ( glob( $theme . $pattern ) as $file ) {
				$files[ substr( $file, strlen( $theme ) + 1 ) ] = array( $file );
			}
		}
		return $files;
	}

	/**
	 * Every setting in the markup is one the block has.
	 *
	 * @dataProvider files
	 *
	 * @param string $file Path.
	 */
	public function test_blocks_have_the_settings( string $file ): void {
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- a local file.
		preg_match_all( '/<!-- wp:(awt\/[a-z-]+) (\{.*?\}) \/?-->/s', (string) file_get_contents( $file ), $blocks, PREG_SET_ORDER );
		$unknown = array();
		foreach ( $blocks as list( , $name, $json ) ) {
			// A pattern can print a translated text into a setting.
			$settings = json_decode( (string) preg_replace( '/<\?php.*?\?>/s', 'x', $json ), true );
			$this->assertIsArray( $settings, $json );
			$type = WP_Block_Type_Registry::get_instance()->get_registered( $name );
			$this->assertNotNull( $type, $name );
			foreach ( array_diff_key( $settings, $type->attributes, array( 'metadata' => 1 ) ) as $key => $value ) {
				$unknown[] = "$name $key";
			}
		}
		$this->assertSame( array(), $unknown );
	}

	/**
	 * The patterns are really there to be read.
	 */
	public function test_there_are_files_to_check(): void {
		$this->assertGreaterThan( 40, count( self::files() ) );
	}
}
