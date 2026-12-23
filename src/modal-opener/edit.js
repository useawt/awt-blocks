import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody, TextControl, SelectControl } from '@wordpress/components';
import { useRowEnter } from '../shared/row-enter';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';

const KIND = [ 'primary', 'secondary', 'tertiary', 'ghost', 'danger' ].map(
	( v ) => ( { value: v, label: v } )
);
const SIZE = [ 'sm', 'md', 'lg', 'xl' ].map( ( v ) => ( {
	value: v,
	label: v,
} ) );

export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	insertBlocksAfter,
	onRemove,
} ) {
	const enterProps = useRowEnter(
		clientId,
		'awt/modal-opener',
		{ text: '' },
		attributes.text,
		insertBlocksAfter
	);
	const { text, kind, size, modalId } = attributes;
	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out.
	const kindChoices = componentOptions(
		'modal-opener',
		'kind',
		KIND,
		attributes
	);
	const sizeChoices = componentOptions(
		'modal-opener',
		'size',
		SIZE,
		attributes
	);
	// The classes are the active design system's, with the variants render.php
	// passes (src/shared/classes-for.js).
	const blockProps = useBlockProps( {
		className:
			classesFor( 'modal', { element: 'opener', kind, size } ) ||
			undefined,
	} );
	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Modal opener', 'awt-blocks' ) }
					initialOpen={ true }
				>
					<ComponentNotes
						component="modal-opener"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<TextControl
						label={ __( 'Modal ID to open', 'awt-blocks' ) }
						help={ __(
							'Use the same ID as the Modal block.',
							'awt-blocks'
						) }
						value={ modalId }
						onChange={ ( v ) => setAttributes( { modalId: v } ) }
					/>
					{ kindChoices && (
						<SelectControl
							label={ __( 'Kind', 'awt-blocks' ) }
							value={ kind }
							options={ withSavedValue(
								kindChoices,
								kind,
								KIND
							) }
							onChange={ ( v ) => setAttributes( { kind: v } ) }
						/>
					) }
					{ sizeChoices && (
						<SelectControl
							label={ __( 'Size', 'awt-blocks' ) }
							value={ size }
							options={ withSavedValue(
								sizeChoices,
								size,
								SIZE
							) }
							onChange={ ( v ) => setAttributes( { size: v } ) }
						/>
					) }
				</PanelBody>
			</InspectorControls>
			<button
				type="button"
				{ ...blockProps }
				onClick={ ( e ) => e.preventDefault() }
			>
				<RichText
					identifier="text"
					tagName="span"
					value={ text }
					onChange={ ( v ) => setAttributes( { text: v } ) }
					allowedFormats={ [] }
					placeholder={ __( 'Button label', 'awt-blocks' ) }
					disableLineBreaks
					{ ...enterProps }
					onRemove={ onRemove }
				/>
			</button>
		</>
	);
}
