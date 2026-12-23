<?php
/**
 * AWT Menu button — server-rendered output.
 *
 * Uses the WAI-ARIA menu-button pattern. Interactivity API ('awt/menu-button')
 * handles open/close, Escape, ArrowDown/ArrowUp, Home, End, and item activation.
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

use function AWT\Blocks\Render\html_attrs;
use function AWT\Blocks\Render\classnames;
use function AWT\Blocks\Render\unique_id;
use function AWT\Blocks\Render\icon;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$label          = isset( $attributes['label'] ) ? (string) $attributes['label'] : __( 'Menu', 'awt-blocks' );
$kind           = isset( $attributes['kind'] ) ? (string) $attributes['kind'] : 'primary';
$size           = isset( $attributes['size'] ) ? (string) $attributes['size'] : 'lg';
$menu_alignment = isset( $attributes['menuAlignment'] ) ? (string) $attributes['menuAlignment'] : 'bottom';
$disabled       = ! empty( $attributes['disabled'] );
$items          = isset( $attributes['items'] ) && is_array( $attributes['items'] ) ? $attributes['items'] : array();

// An item with no label has nothing to read or click, and no name.
$items = array_filter(
	$items,
	static fn( $item ): bool => is_array( $item ) && ! \AWT\Blocks\Render\is_blank( (string) ( $item['label'] ?? '' ) )
);

// A menu button with no label has nothing on it and no name. A new one starts
// empty. One with no items would open an empty menu.
if ( \AWT\Blocks\Render\is_blank( $label ) || ! $items ) {
	return;
}

$menu_id    = unique_id( 'awt-menu' );
$trigger_id = $menu_id . '-trigger';

$ds = function_exists( '\AWT\Theme\DesignSystem\get_active' ) ? \AWT\Theme\DesignSystem\get_active() : null;

// Carbon's .cds--menu-button is inline-block (and theme.css sets position:
// relative). Merging it onto the wp-block wrapper breaks the editor's
// constrained-layout centering. Outer wrapper stays block-level; inner div
// holds the Carbon class.
$wrapper_attrs = get_block_wrapper_attributes(
	array(
		'class'               => 'awt-block-wrap',
		'data-wp-interactive' => 'awt/menu-button',
	)
);

$context_json = wp_json_encode(
	array(
		'open'        => false,
		'activeIndex' => -1,
	)
);

// See `button/render.php`: `cds--btn--{size}` sets no height, only
// `cds--layout--size-{size}` does, so without it the trigger sits at Carbon's
// `lg` default whatever size is chosen.
$layout_size_class = in_array( $size, array( 'xs', 'sm', 'md', 'lg', 'xl', '2xl' ), true )
	? 'cds--layout--size-' . $size
	: '';

$root_class      = $ds ? $ds->classes_for( 'menu-button' ) : 'cds--menu-button';
$trigger_class   = $ds ? $ds->classes_for(
	'menu-button',
	array(
		'element' => 'trigger',
		'kind'    => $kind,
		'size'    => $size,
	)
) : classnames(
	'cds--btn',
	array( $kind, $size ),
	trim( $layout_size_class . ' cds--menu-button__trigger' )
);
$menu_class      = $ds ? $ds->classes_for(
	'menu-button',
	array(
		'element'       => 'menu',
		'menuAlignment' => $menu_alignment,
	)
) : 'cds--menu cds--menu--' . $menu_alignment;
$menu_item_class = $ds ? $ds->classes_for( 'menu-button', array( 'element' => 'menu-item' ) ) : 'cds--menu-item';
$item_btn_class  = $ds ? $ds->classes_for( 'menu-button', array( 'element' => 'menu-item-button' ) ) : 'cds--menu-item__button';

// aria-expanded + hidden are mutated imperatively by view.js (per phase-1 §2
// #8 default). No data-wp-bind needed; initial values come from this render.
$trigger_attrs = html_attrs(
	array(
		'type'                => 'button',
		'id'                  => $trigger_id,
		'class'               => $trigger_class,
		'aria-haspopup'       => 'menu',
		'aria-controls'       => $menu_id,
		'aria-expanded'       => 'false',
		'disabled'            => $disabled,
		'data-wp-on--click'   => 'actions.toggle',
		'data-wp-on--keydown' => 'actions.triggerKeydown',
	)
);

$menu_attrs = html_attrs(
	array(
		'id'                  => $menu_id,
		'class'               => $menu_class,
		'role'                => 'menu',
		'aria-labelledby'     => $trigger_id,
		'data-wp-on--keydown' => 'actions.menuKeydown',
	)
);

$html  = '<div ' . $wrapper_attrs . ' data-wp-context=\'' . esc_attr( $context_json ) . '\'>';
$html .= '<div class="' . esc_attr( $root_class ) . '">';
$html .= '<button' . $trigger_attrs . '>';
$html .= wp_kses_post( $label );
// The chevron carries `cds--btn__icon`: Carbon's CSS uses that class for
// (a) positioning (margin-inline-start: 0.5rem so it sits a half-step from
// the label), and (b) the 110ms rotate transition. The open-state rotation
// (180deg) is wired by toggling `cds--menu-button__trigger--open` on the
// button from view.js — Carbon's selector `.cds--menu-button__trigger--open
// svg { transform: rotate(180deg) }` then fires.
$html .= icon( 'chevron-down', 16, 'cds--btn__icon' );
$html .= '</button>';
$html .= '<ul' . $menu_attrs . ' hidden>';

foreach ( $items as $idx => $item ) {
	$item_label    = isset( $item['label'] ) ? (string) $item['label'] : '';
	$item_value    = isset( $item['value'] ) ? (string) $item['value'] : '';
	$item_link     = isset( $item['link'] ) ? (string) $item['link'] : '';
	$item_disabled = ! empty( $item['disabled'] );

	// The button or link is the menu item, since it is what takes focus; the
	// <li> is only a wrapper. With the role on the <li>, arrowing landed on a plain
	// button: "Edit, button" instead of "Edit, menu item, 1 of 3" (reported by
	// the outside accessibility review, 2026-10-14). A disabled item keeps
	// focus, as a menu's disabled items should, so it is `aria-disabled`, not
	// `disabled`, and has no click action.
	$item_attrs = html_attrs(
		array(
			'class'      => $menu_item_class . ( $item_disabled ? ' cds--menu-item--disabled' : '' ),
			'role'       => 'none',
			'data-index' => $idx,
		)
	);

	// An item with a link is a link, so it can be opened in a new tab and its
	// address read or copied; the browser follows it. It was a button that
	// view.js sent to the address. `data-value` is for form/app consumers that
	// listen for the `awt:menu-select` event, which view.js sends for both. A
	// disabled item goes nowhere, so it stays a button.
	$item_href    = $item_disabled ? '' : esc_url( $item_link );
	$item_tag     = $item_href !== '' ? 'a' : 'button';
	$action_attrs = html_attrs(
		array(
			'type'              => $item_tag === 'button' ? 'button' : null,
			'href'              => $item_href !== '' ? $item_href : null,
			'class'             => $item_btn_class,
			'data-value'        => $item_value,
			'role'              => 'menuitem',
			'data-wp-on--click' => $item_disabled ? null : 'actions.selectItem',
			'tabindex'          => '-1',
			'aria-disabled'     => $item_disabled ? 'true' : null,
		)
	);

	$html .= '<li' . $item_attrs . '>';
	$html .= '<' . $item_tag . $action_attrs . '>' . wp_kses_post( $item_label ) . '</' . $item_tag . '>';
	$html .= '</li>';
}
$html .= '</ul>';
$html .= '</div>';
$html .= '</div>';

echo $html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above.
