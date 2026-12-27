<?php
/**
 * AWT Code snippet — server-rendered output.
 *
 * @var array $attributes
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

use function AWT\Blocks\Render\icon;
use function AWT\Blocks\Render\text_or;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$variant  = isset( $attributes['variant'] ) ? (string) $attributes['variant'] : 'multi';
$code     = isset( $attributes['code'] ) ? (string) $attributes['code'] : '';
$language = isset( $attributes['language'] ) ? (string) $attributes['language'] : '';
// An emptied label keeps its default, so the button always has a name.
$copy_label    = text_or( (string) ( $attributes['copyLabel'] ?? '' ), __( 'Copy', 'awt-blocks' ) );
$copied_label  = text_or( (string) ( $attributes['copiedLabel'] ?? '' ), __( 'Copied', 'awt-blocks' ) );
$hide_copy_btn = ! empty( $attributes['hideCopyBtn'] );

$ds = function_exists( '\AWT\Theme\DesignSystem\get_active' ) ? \AWT\Theme\DesignSystem\get_active() : null;

$is_inline = $variant === 'inline';

$root_class            = $ds ? $ds->classes_for( 'code-snippet', array( 'variant' => $variant ) ) : 'cds--snippet cds--snippet--' . $variant;
$copy_btn_class        = $ds ? $ds->classes_for( 'code-snippet', array( 'element' => 'copy-button' ) ) : 'cds--snippet-button cds--copy-btn';
$copy_btn_inline_class = $ds ? $ds->classes_for( 'code-snippet', array( 'element' => 'copy-button-inline' ) ) : 'cds--snippet-button cds--copy-btn cds--snippet-button--inline';
$container_class       = $ds ? $ds->classes_for( 'code-snippet', array( 'element' => 'container' ) ) : 'cds--snippet-container';

// A single- or multi-line snippet's scrolling box is a tab stop only while
// its code overflows, so a keyboard user can scroll it (view.js decides, on
// load and whenever the box changes size). While it is one it is a region
// named "Code snippet", or the name set in the Accessibility panel. It used
// to be a tab stop always, with no role or name, even when nothing scrolled
// (reported by the outside accessibility review, 2026-10-15). Carbon's own
// is always a tab stop, a read-only text box named "Copy to clipboard".
// Snippets that share the default name are numbered in page order by view.js.
$context = array(
	'copyLabel'   => $copy_label,
	'copiedLabel' => $copied_label,
);
$extra   = array();
if ( ! $is_inline ) {
	$context['regionLabel'] = __( 'Code snippet', 'awt-blocks' );
	$extra['data-wp-init']  = 'callbacks.watchScroll';
	wp_interactivity_state(
		'awt/code-snippet',
		array(
			/* translators: %d: the snippet's number on the page, for example "Code snippet 2". */
			'regionLabelNumbered' => __( 'Code snippet %d', 'awt-blocks' ),
		)
	);
}
$wrapper_attrs = get_block_wrapper_attributes(
	array_merge(
		array(
			'class'               => $root_class,
			'data-wp-interactive' => 'awt/code-snippet',
			'data-wp-context'     => wp_json_encode( $context ),
		),
		$extra
	)
);

$code_attrs = $language !== '' ? sprintf( ' data-language="%s"', esc_attr( $language ) ) : '';

// Code reads left to right in every language. On a right-to-left page it took
// the page's direction: punctuation moved to the wrong end of each line and a
// long snippet opened scrolled to its end. The direction goes on the box that
// holds the code, so it scrolls from the start of the line too.
$code_dir = ' dir="ltr"';

// The copy button sits in Carbon's tooltip, which opens with the "Copied"
// text for two seconds after a copy, and a status message says the same to
// screen readers. Before, a copy only swapped the button's own name, which
// most screen readers do not announce on the button you are on, and showed no
// text (reported by the outside accessibility review, 2026-10-15). Carbon
// shows the tooltip but renames the button; here the name stays "Copy". The
// tooltip opens beside a block snippet's button, inside the snippet: to the
// left, or to the right on a right-to-left page, where the button is at the left
// end (Carbon's "left" and "right" are the same side on every page). Below an
// inline one's.
$copy_with_tip = static function ( string $button_class, string $align ) use ( $copy_label, $copied_label ): string {
	return sprintf(
		'<span class="cds--popover-container cds--popover--caret cds--popover--high-contrast cds--popover--%1$s cds--tooltip cds--icon-tooltip awt-snippet-copy"><button type="button" class="%2$s" aria-label="%3$s" data-wp-on--click="actions.copy">%4$s</button><span class="cds--popover" aria-hidden="true"><span class="cds--popover-content cds--tooltip-content">%5$s</span><span class="cds--popover-caret"></span></span></span><span class="cds--visually-hidden" role="status"></span>',
		esc_attr( $align ),
		esc_attr( $button_class ),
		esc_attr( $copy_label ),
		icon( 'copy', 16 ),
		esc_html( $copied_label )
	);
};

$copy_btn = '';
if ( ! $is_inline && ! $hide_copy_btn ) {
	$copy_btn = $copy_with_tip( $copy_btn_class, is_rtl() ? 'right' : 'left' );
}

if ( $is_inline ) {
	printf(
		'<span %1$s><code%2$s%5$s>%3$s</code>%4$s</span>',
		$wrapper_attrs, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- get_block_wrapper_attributes() output is pre-escaped by core.
		$code_attrs, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built with esc_attr() above.
		esc_html( $code ),
		$hide_copy_btn ? '' : ' ' . $copy_with_tip( $copy_btn_inline_class, 'bottom' ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built above with every dynamic part escaped; icon() returns vetted plugin-bundled SVG markup.
		$code_dir // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- literal attribute set above, no dynamic input.
	);
	return;
}

// Carbon wraps the <pre><code> in a `.cds--snippet-container` whose
// `overflow-x: auto` isolates the scrolling region from the copy button.
// Without the wrapper, the snippet's `overflow-x: auto` collides with the
// absolutely-positioned button: long code scrolls underneath the button
// and only becomes visible after the user scrolls past the button hit-box.
// Adding the container also matches Carbon's expected DOM, so its CSS
// (padding-inline-start: 1rem on the container, padding-inline-end: 2.5rem
// on the snippet) lines up cleanly with our overrides.

/*
 * The tab stop has to sit on whichever element actually scrolls, and that is a
 * different element for each variant:
 *
 *   single — our own rule scrolls the container
 *            (`.cds--snippet--single .cds--snippet-container { overflow-x: auto }`)
 *   multi  — CARBON scrolls the <pre>
 *            (`.cds--snippet--multi .cds--snippet-container pre { overflow: auto }`)
 *
 * Both variants used to put `tabindex="0"` on the container, which is correct
 * for single and wrong for multi: there the tab stop landed on a box that does
 * not scroll, one level above the box that does, so a keyboard user could focus
 * the snippet and still not reach the code past the right edge (WCAG 2.1.1; axe
 * `scrollable-region-focusable`, which pointed at the <pre>, not the container).
 * Only the scrolling element is focusable now. The `tabindex` printed here is
 * the starting state, so a page without scripts can still be scrolled from the
 * keyboard; view.js then keeps it only while the code overflows, and adds the
 * region role and name with it (see the context above).
 */
$is_multi        = 'multi' === $variant;
$container_extra = $is_multi ? '' : ' tabindex="0"';
$pre_extra       = $is_multi ? ' tabindex="0"' : '';

printf(
	'<div %1$s><div class="%5$s"%6$s%8$s><pre%7$s><code%2$s>%3$s</code></pre></div>%4$s</div>',
	$wrapper_attrs, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- get_block_wrapper_attributes() output is pre-escaped by core.
	$code_attrs, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built with esc_attr() above.
	esc_html( $code ),
	$copy_btn, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built above with all dynamic parts escaped.
	esc_attr( $container_class ),
	$container_extra, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- literal attribute chosen above, no dynamic input.
	$pre_extra, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- literal attribute chosen above, no dynamic input.
	$code_dir // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- literal attribute set above, no dynamic input.
);
