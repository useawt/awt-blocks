<?php
/**
 * AWT Checkbox — server-rendered output.
 *
 * @package AWT\Blocks
 */

declare( strict_types = 1 );

use function AWT\Blocks\Render\html_attrs;
use function AWT\Blocks\Render\unique_id;
use function AWT\Blocks\Render\describedby;
use function AWT\Blocks\Render\icon;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// A new field starts with an empty label. Left that way, it keeps the word it
// used to start with, so the field still has a name.
$label         = \AWT\Blocks\Render\text_or( (string) ( $attributes['label'] ?? '' ), __( 'Checkbox label', 'awt-blocks' ) );
$name          = isset( $attributes['name'] ) ? (string) $attributes['name'] : '';
$value         = isset( $attributes['value'] ) ? (string) $attributes['value'] : '';
$checked       = ! empty( $attributes['checked'] );
$disabled      = ! empty( $attributes['disabled'] );
$indeterminate = ! empty( $attributes['indeterminate'] );
$required      = ! empty( $attributes['required'] );
$helper_text   = isset( $attributes['helperText'] ) ? (string) $attributes['helperText'] : '';
$invalid       = ! empty( $attributes['invalid'] );
$invalid_text  = isset( $attributes['invalidText'] ) ? (string) $attributes['invalidText'] : '';

$input_id   = unique_id( 'awt-checkbox' );
$helper_id  = $helper_text !== '' ? $input_id . '-helper' : '';
$invalid_id = ( $invalid && $invalid_text !== '' ) ? $input_id . '-error' : '';

$describedby = describedby( array( $helper_id, $invalid_id ) );

$ds = function_exists( '\AWT\Theme\DesignSystem\get_active' ) ? \AWT\Theme\DesignSystem\get_active() : null;

$cb_root_class        = $ds ? $ds->classes_for( 'checkbox', array( 'invalid' => $invalid ) ) : 'cds--form-item cds--checkbox-wrapper' . ( $invalid ? ' cds--checkbox-wrapper--invalid' : '' );
$cb_input_class       = $ds ? $ds->classes_for( 'checkbox', array( 'element' => 'input' ) ) : 'cds--checkbox';
$cb_label_class       = $ds ? $ds->classes_for( 'checkbox', array( 'element' => 'label' ) ) : 'cds--checkbox-label';
$cb_label_text_class  = $ds ? $ds->classes_for( 'checkbox', array( 'element' => 'label-text' ) ) : 'cds--checkbox-label-text';
$cb_helper_class      = $ds ? $ds->classes_for( 'checkbox', array( 'element' => 'helper-text' ) ) : 'cds--form__helper-text';
$cb_requirement_class = $ds ? $ds->classes_for( 'checkbox', array( 'element' => 'requirement' ) ) : 'cds--form-requirement';
$cb_validation_class  = $ds ? $ds->classes_for( 'checkbox', array( 'element' => 'validation' ) ) : 'cds--checkbox__validation-msg';
$cb_icon_class        = $ds ? $ds->classes_for( 'checkbox', array( 'element' => 'icon' ) ) : 'cds--checkbox__invalid-icon';

// An invalid checkbox follows Carbon's: the wrapper's `--invalid` modifier, and
// the message inside `__validation-msg` with Carbon's error icon. Carbon's CSS
// shows a checkbox's message only there, so before this the message rendered
// with `display: none`, and only a screen reader, through `aria-describedby`,
// could reach it (found 2026-12-22). The icon is decorative. Every class here
// comes from the design system, so the editor preview names them the same way.

$wrapper_attrs = get_block_wrapper_attributes( array( 'class' => $cb_root_class ) );

$input_attrs = html_attrs(
	array(
		'type'               => 'checkbox',
		'id'                 => $input_id,
		'class'              => $cb_input_class,
		'name'               => $name,
		'value'              => $value,
		'checked'            => $checked,
		'disabled'           => $disabled,
		'required'           => $required,
		'aria-describedby'   => $describedby,
		'aria-invalid'       => $invalid ? 'true' : null,
		'data-indeterminate' => $indeterminate ? 'true' : null,
	)
);

$html  = '<div ' . $wrapper_attrs . '>';
$html .= '<input' . $input_attrs . ' />';
$html .= '<label for="' . esc_attr( $input_id ) . '" class="' . esc_attr( $cb_label_class ) . '">';
$html .= '<span class="' . esc_attr( $cb_label_text_class ) . '">' . wp_kses_post( $label ) . '</span>';
$html .= '</label>';

if ( $invalid ) {
	$html .= '<div class="' . esc_attr( $cb_validation_class ) . '">' . icon( 'warning--filled', 16, $cb_icon_class );
	if ( $invalid_text !== '' ) {
		$html .= '<div id="' . esc_attr( $invalid_id ) . '" class="' . esc_attr( $cb_requirement_class ) . '">' . wp_kses_post( $invalid_text ) . '</div>';
	}
	$html .= '</div>';
}
if ( $helper_text !== '' ) {
	$html .= '<div id="' . esc_attr( $helper_id ) . '" class="' . esc_attr( $cb_helper_class ) . '">' . wp_kses_post( $helper_text ) . '</div>';
}
$html .= '</div>';

echo $html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- All values escaped above.
