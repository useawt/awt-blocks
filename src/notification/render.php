<?php
/**
 * AWT Notification — server-rendered output.
 *
 * Inline (banner) + toast variants. Role + aria-live wire automatic
 * announcement on render.
 *
 * @var array $attributes
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

use function AWT\Blocks\Render\icon;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$kind               = isset( $attributes['kind'] ) ? (string) $attributes['kind'] : 'info';
$notification_title = isset( $attributes['title'] ) ? (string) $attributes['title'] : __( 'Notification', 'awt-blocks' );
$subtitle           = isset( $attributes['subtitle'] ) ? (string) $attributes['subtitle'] : '';
$caption            = isset( $attributes['caption'] ) ? (string) $attributes['caption'] : '';

// A new notification starts with an empty title. With no text at all it
// would be an icon in a box.
if ( \AWT\Blocks\Render\is_blank( $notification_title . $subtitle . $caption ) ) {
	return;
}

$low_contrast = ! empty( $attributes['lowContrast'] );
$hide_close   = ! empty( $attributes['hideCloseButton'] );
$variant      = isset( $attributes['variant'] ) ? (string) $attributes['variant'] : 'inline';

$ds = function_exists( '\AWT\Theme\DesignSystem\get_active' ) ? \AWT\Theme\DesignSystem\get_active() : null;

$base    = $variant === 'toast' ? 'cds--toast-notification' : 'cds--inline-notification';
$classes = array( $base, $base . '--' . $kind );
if ( $low_contrast ) {
	$classes[] = $base . '--low-contrast';
}

$root_class = $ds ? $ds->classes_for(
	'notification',
	array(
		'variant'     => $variant,
		'kind'        => $kind,
		'lowContrast' => $low_contrast,
	)
) : implode( ' ', $classes );

// Each part's classes, asked of the design system as the root's are. An
// empty answer prints no class attribute.
$part_attr = static function ( string $element ) use ( $ds, $base, $variant ): string {
	$part_class = $ds
		? $ds->classes_for(
			'notification',
			array(
				'element' => $element,
				'variant' => $variant,
			)
		)
		: $base . '__' . $element;
	return $part_class !== '' ? ' class="' . esc_attr( $part_class ) . '"' : '';
};

// Carbon's notifications use the FILLED icon variants at 20px so the glyphs
// read clearly against the dark / tinted backgrounds and align with the title
// row. Outline icons (Stage 0 fallback) end up looking thin and washed out
// against Carbon's notification backgrounds.
$kind_icon_map = array(
	'info'    => 'information--filled',
	'success' => 'checkmark--filled',
	'warning' => 'warning--alt--filled',
	'error'   => 'error--filled',
);
$kind_icon     = $kind_icon_map[ $kind ] ?? 'information--filled';

// The kind as words, read before the title. Colour and the icon were the only
// signs of it, and the icon is hidden from screen readers, so a warning was
// read as a plain message (reported by the outside accessibility review,
// 2026-10-14). Carbon names the icon instead (`statusIconDescription`, which
// defaults to "notification"); hidden text in the title reads as one
// sentence, "Warning: The events feed changes on 1 October". A difference
// from Carbon, D10 in the Stage 1 spec.
$kind_labels = array(
	'info'    => __( 'Information:', 'awt-blocks' ),
	'success' => __( 'Success:', 'awt-blocks' ),
	'warning' => __( 'Warning:', 'awt-blocks' ),
	'error'   => __( 'Error:', 'awt-blocks' ),
);
$kind_label  = $kind_labels[ $kind ] ?? $kind_labels['info'];

// The Role chosen in the Accessibility panel, or the kind's own. The panel's
// choice did nothing until 2026-12-27: the filter that writes it
// (global-controls.php) never replaces a role the block has set. A note is
// text beside the page's own and is not announced when it appears.
$live_of           = array(
	'alert'  => 'assertive',
	'status' => 'polite',
	'note'   => '',
);
$notification_role = isset( $attributes['awtRole'] ) ? (string) $attributes['awtRole'] : '';
if ( ! isset( $live_of[ $notification_role ] ) ) {
	$notification_role = $kind === 'error' ? 'alert' : 'status';
}

$wrapper_extra = array(
	'class' => $root_class,
	'role'  => $notification_role,
);
if ( $live_of[ $notification_role ] !== '' ) {
	$wrapper_extra['aria-live'] = $live_of[ $notification_role ];
}
if ( ! $hide_close ) {
	// The close button dismisses via the Interactivity API (view.js). The
	// reactive `hidden` binding takes the whole notification out of the
	// accessibility tree on dismiss — Carbon's reference removes the node.
	$wrapper_extra['data-wp-interactive']  = 'awt/notification';
	$wrapper_extra['data-wp-context']      = wp_json_encode( array( 'dismissed' => false ) );
	$wrapper_extra['data-wp-bind--hidden'] = 'context.dismissed';
}
$wrapper_attrs = get_block_wrapper_attributes( $wrapper_extra );

// The close button names the notification it closes: every one was just
// "Close notification", so a page of them listed identical buttons (outside
// accessibility review, 2026-10-21). The title, or the subtitle when there is
// no title. Carbon's own is a fixed "close notification".
$close_subject = '';
foreach ( array( $notification_title, $subtitle ) as $candidate ) {
	$close_subject = trim( html_entity_decode( wp_strip_all_tags( $candidate ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
	if ( '' !== $close_subject ) {
		break;
	}
}
$close_name = '' === $close_subject
	? __( 'Close notification', 'awt-blocks' )
	/* translators: %s: the notification's title, for example "Connection lost". */
	: sprintf( __( 'Close notification: %s', 'awt-blocks' ), $close_subject );

$close_btn = $hide_close
	? ''
	: sprintf(
		'<button type="button"%1$s aria-label="%2$s" data-wp-on--click="actions.dismiss">%3$s</button>',
		$part_attr( 'close-button' ),
		esc_attr( $close_name ),
		// Carbon's notification close button uses a 20px icon — matches the 20px
		// kind icon and the editor preview's hardcoded 20×20 SVG. The helper
		// defaults to 16, which made the published close glyph smaller than the
		// editor's; pin it to 20 for editor/front-end parity.
		icon( 'close', 20 )
	);

$caption_html = ( $variant === 'toast' && $caption !== '' )
	? sprintf( '<div%1$s>%2$s</div>', $part_attr( 'caption' ), wp_kses_post( $caption ) )
	: '';

printf(
	'<div %1$s>'
	. '<div%2$s>'
	. '<div%9$s aria-hidden="true">%3$s</div>'
	. '<div%10$s>'
	. '<p%11$s><span class="cds--visually-hidden">%8$s </span>%4$s%5$s</p>'
	. '%6$s'
	. '</div>'
	. '</div>'
	. '%7$s'
	. '</div>',
	$wrapper_attrs, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- get_block_wrapper_attributes() output is pre-escaped by core.
	$part_attr( 'details' ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built by $part_attr() with esc_attr().
	$kind_icon ? icon( $kind_icon, 20 ) : '', // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- icon() returns vetted plugin-bundled SVG markup.
	wp_kses_post( $notification_title ),
	$subtitle !== '' ? ' <span' . $part_attr( 'subtitle' ) . '>' . wp_kses_post( $subtitle ) . '</span>' : '', // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built by $part_attr() with esc_attr(), and wp_kses_post().
	$caption_html, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built above with all dynamic parts escaped.
	$close_btn, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built above with all dynamic parts escaped.
	esc_html( $kind_label ),
	$part_attr( 'icon' ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built by $part_attr() with esc_attr().
	$part_attr( 'text-wrapper' ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built by $part_attr() with esc_attr().
	$part_attr( 'title' ) // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built by $part_attr() with esc_attr().
);
