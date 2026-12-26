<?php
/**
 * AWT Side nav divider — server-rendered output.
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$ds = function_exists( '\AWT\Theme\DesignSystem\get_active' ) ? \AWT\Theme\DesignSystem\get_active() : null;

$divider_class = $ds ? $ds->classes_for( 'side-nav', array( 'element' => 'divider' ) ) : 'cds--side-nav__divider';

// Hidden from screen readers: the line is for the eye, and the sections it
// divides have names of their own. It was a `role="separator"`, as in Carbon,
// but a list may hold list items only (axe `aria-required-children`, reported
// 2026-12-26). It stays an `<li>` because that is all a `<ul>` can hold.
$wrapper_attrs = get_block_wrapper_attributes(
	array(
		'class'       => $divider_class,
		'aria-hidden' => 'true',
	)
);

printf( '<li %1$s></li>', $wrapper_attrs ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- get_block_wrapper_attributes() output is pre-escaped by core.
