<?php
/**
 * Every Tile group is a choice of its own.
 *
 * Radio buttons with one name are one choice, wherever they are in a form. A
 * new Tile group always starts with the same group name, and a copied one keeps
 * the name of the first, so picking a tile in one group cleared the other
 * (reported 2026-12-26). A group whose name an earlier group already uses gets
 * a number added: "tile-choice", then "tile-choice-2".
 *
 * Only within one form, or outside any. A form sends the name with the
 * choice, so two forms keep the names their author gave: they are separate
 * choices already, and the same form can be on a page twice.
 *
 * This works on the finished HTML, so it holds for any design system's markup
 * that prints the author's group name on its radio buttons.
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

namespace AWT\Blocks\TileGroups;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The forms being rendered, the innermost last, each as a number of its own.
 * A block does not know the form it is in, and a form renders after what is in
 * it, so this follows them as they start and end.
 *
 * @param string $step 'start', 'end', or '' to only read.
 * @return int The current form's number; 0 outside any form.
 */
function current_form( string $step = '' ): int {
	static $open  = array();
	static $count = 0;
	if ( 'start' === $step ) {
		$open[] = ++$count;
	} elseif ( 'end' === $step ) {
		array_pop( $open );
	}
	return $open ? (int) end( $open ) : 0;
}

add_filter(
	'pre_render_block',
	// Last, so a form another filter prints in its place is not counted: that
	// one never gets to its end below.
	static function ( $printed, array $block ) {
		if ( null === $printed && 'awt/form' === ( $block['blockName'] ?? '' ) ) {
			current_form( 'start' );
		}
		return $printed;
	},
	PHP_INT_MAX,
	2
);

add_filter(
	'render_block_awt/form',
	static function ( string $content ): string {
		current_form( 'end' );
		return $content;
	}
);

/**
 * The group names the tiles in a Tile group have.
 *
 * @param array $blocks Parsed blocks, the group's own.
 * @return string[] Names, each once.
 */
function names_in( array $blocks ): array {
	$names = array();
	foreach ( $blocks as $block ) {
		$name = (string) ( $block['attrs']['groupName'] ?? '' );
		if ( 'awt/tile' === ( $block['blockName'] ?? '' ) && '' !== $name ) {
			$names[ $name ] = $name;
		}
	}
	return array_values( $names );
}

/**
 * A group name no earlier Tile group uses: the author's, or that with a number.
 *
 * The names used so far live in a non-persistent object cache group, as in
 * first_use_id(): they last one request, and the test suite's flush clears
 * them.
 *
 * @param string $name The author's name.
 * @param int    $form The form it is in.
 * @return string The name to print.
 */
function free_name( string $name, int $form ): string {
	$group = 'awt-blocks-tile-groups';
	wp_cache_add_non_persistent_groups( $group );
	$used = wp_cache_get( (string) $form, $group );
	$used = is_array( $used ) ? $used : array();
	$free = $name;
	for ( $i = 2; isset( $used[ $free ] ); $i++ ) {
		$free = $name . '-' . $i;
	}
	$used[ $free ] = true;
	wp_cache_set( (string) $form, $used, $group );
	return $free;
}

add_filter(
	'render_block_awt/tile-group',
	static function ( string $content, array $block ): string {
		$new = array();
		foreach ( names_in( $block['innerBlocks'] ?? array() ) as $name ) {
			$free = free_name( $name, current_form() );
			if ( $free !== $name ) {
				$new[ $name ] = $free;
			}
		}
		if ( ! $new ) {
			return $content;
		}
		$tags = new \WP_HTML_Tag_Processor( $content );
		while ( $tags->next_tag( 'INPUT' ) ) {
			$name = $tags->get_attribute( 'name' );
			if ( is_string( $name ) && isset( $new[ $name ] )
				&& 'radio' === strtolower( (string) $tags->get_attribute( 'type' ) ) ) {
				$tags->set_attribute( 'name', $new[ $name ] );
			}
		}
		return $tags->get_updated_html();
	},
	10,
	2
);
