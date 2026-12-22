/**
 * Settings a block's sidebar offers, which other code can narrow, and notes
 * it can show at the top of the sidebar.
 *
 * `awt.componentOptions` (`@wordpress/hooks`) receives the choices for one
 * setting and `{ component, setting, attributes }`, plus whatever else the
 * block knows about where it sits (a FAQ question passes `inAccordion`):
 *   - for a select, an array of `{ label, value }`; return fewer to offer
 *     fewer, or `null` to leave the control out;
 *   - for a toggle or a whole panel, `true`; return `null` to leave it out.
 * Unchanged means the block's own choices.
 *
 * `awt.componentNotes` receives `[]` and `{ component, attributes }`, plus
 * the same extra context, and returns
 * `{ status: 'warning' | 'info', message, action? }` items. Each is shown as
 * a notice that stays; an `action` of `{ label, attributes }` becomes a
 * button that sets those attributes.
 *
 * A block leaves its own panel out when the filters leave it no control and
 * no note (`hasComponentNotes()`), so the sidebar shows no empty panel.
 *
 * Nothing here changes a saved value. A select whose saved value is not
 * among its choices keeps showing it, so the block never looks as if it
 * changed.
 */

import { Notice } from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';

/**
 * The choices for one setting after the `awt.componentOptions` filter.
 *
 * @param {string} component  Component name, such as 'button'.
 * @param {string} setting    Attribute the control sets.
 * @param {*}      options    The block's own choices, or true for a toggle or panel.
 * @param {Object} attributes The block's attributes.
 * @param {Object} context    More the block knows, such as `{ inAccordion }`.
 * @return {*} The choices, or null to leave the control out.
 */
export function componentOptions(
	component,
	setting,
	options,
	attributes,
	context = {}
) {
	const result = applyFilters( 'awt.componentOptions', options, {
		...context,
		component,
		setting,
		attributes,
	} );
	if ( result === null ) {
		return null;
	}
	if ( Array.isArray( options ) && ! Array.isArray( result ) ) {
		return options;
	}
	return result;
}

/**
 * The choices with the saved value among them, labelled as the block's own
 * list labels it, or by the value itself when that list does not have it.
 *
 * @param {Array}  options Choices to show.
 * @param {string} value   The saved value.
 * @param {Array}  all     The block's own full list of choices.
 * @return {Array} Choices that include the saved value.
 */
export function withSavedValue( options, value, all ) {
	if ( options.some( ( o ) => o.value === value ) ) {
		return options;
	}
	const own = all.find( ( o ) => o.value === value );
	return [ ...options, { label: own ? own.label : String( value ), value } ];
}

/**
 * The notes the `awt.componentNotes` filter gives a block, leaving out any
 * with no message.
 *
 * @param {string} component  Component name, such as 'button'.
 * @param {Object} attributes The block's attributes.
 * @param {Object} context    More the block knows, such as `{ inAccordion }`.
 * @return {Array} The notes.
 */
function componentNotes( component, attributes, context = {} ) {
	const notes = applyFilters( 'awt.componentNotes', [], {
		...context,
		component,
		attributes,
	} );
	return Array.isArray( notes )
		? notes.filter( ( note ) => note && note.message )
		: [];
}

/**
 * Whether the `awt.componentNotes` filter gives a block any note, so a panel
 * with no control left in it still shows when it has one.
 *
 * @param {string} component  Component name, such as 'button'.
 * @param {Object} attributes The block's attributes.
 * @param {Object} context    More the block knows, such as `{ inAccordion }`.
 * @return {boolean} True when there is a note to show.
 */
export function hasComponentNotes( component, attributes, context = {} ) {
	return componentNotes( component, attributes, context ).length > 0;
}

/**
 * The notes from the `awt.componentNotes` filter, as notices that stay.
 *
 * @param {Object}   props               Props.
 * @param {string}   props.component     Component name, such as 'button'.
 * @param {Object}   props.attributes    The block's attributes.
 * @param {Function} props.setAttributes The block's setAttributes.
 * @param {boolean}  props.inset         Pad the notes, for a sidebar with no
 *                                       panel around them.
 * @param {Object}   props.context       More the block knows, such as
 *                                       `{ inAccordion }`.
 * @return {Element|null} The notices.
 */
export function ComponentNotes( {
	component,
	attributes,
	setAttributes,
	inset = false,
	context = {},
} ) {
	const notes = componentNotes( component, attributes, context );
	if ( notes.length === 0 ) {
		return null;
	}
	return (
		<div
			style={ {
				marginBlockEnd: '16px',
				paddingInline: inset ? '16px' : undefined,
			} }
		>
			{ notes.map( ( note, i ) => (
				<Notice
					key={ i }
					status={ note.status === 'warning' ? 'warning' : 'info' }
					isDismissible={ false }
					actions={
						note.action
							? [
									{
										label: note.action.label,
										variant: 'secondary',
										onClick: () =>
											setAttributes(
												note.action.attributes
											),
									},
							  ]
							: []
					}
				>
					{ note.message }
				</Notice>
			) ) }
		</div>
	);
}
