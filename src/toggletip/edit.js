import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import {
	PanelBody,
	TextControl,
	SelectControl,
	TextareaControl,
} from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	hasComponentNotes,
	ComponentNotes,
} from '../shared/component-settings';
import { PLACEMENT_OPTIONS } from '../shared/placement-options';
import buttonName from './button-name';

export default function Edit( { attributes, setAttributes, isSelected } ) {
	const { label, description, ariaLabel, align } = attributes;

	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out, and a
	// panel with no control and no note left in it is left out.
	const shows = ( setting ) =>
		componentOptions( 'toggletip', setting, true, attributes ) !== null;
	const showLabel = shows( 'label' );
	const showAriaLabel = shows( 'ariaLabel' );
	const showDescription = shows( 'description' );
	const alignChoices = componentOptions(
		'toggletip',
		'align',
		PLACEMENT_OPTIONS,
		attributes
	);
	const showPanel =
		showLabel ||
		showAriaLabel ||
		showDescription ||
		alignChoices ||
		hasComponentNotes( 'toggletip', attributes );

	// The preview's parts, and free's own arrangement of them, which mirrors
	// render.php and Carbon's reference DOM (label outside the popover
	// container; popover > popover-content > toggletip-content). The popover
	// stays closed in the canvas: the description is edited in the sidebar.
	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js); an empty answer leaves the
	// attribute out. Another design system can arrange the same parts
	// differently, in a root of its own, through `awt.componentPreview`. Both
	// elements are always there, also with an empty label, which free's own
	// arrangement leaves out.
	const parts = {
		label: (
			<RichText
				identifier="label"
				tagName="span"
				className={
					classesFor( 'toggletip', { element: 'label' } ) || undefined
				}
				value={ label }
				onChange={ ( v ) => setAttributes( { label: v } ) }
				placeholder={ __( 'Label', 'awt-blocks' ) }
				allowedFormats={ [] }
				disableLineBreaks
			/>
		),
		button: (
			<button
				type="button"
				className={
					classesFor( 'toggletip', { element: 'button' } ) ||
					undefined
				}
				aria-label={ buttonName( ariaLabel, label ) }
				aria-expanded="false"
				onClick={ ( e ) => e.preventDefault() }
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 16 16"
					width="16"
					height="16"
					fill="currentColor"
					aria-hidden="true"
					focusable="false"
				>
					<path d="M8.5 11V6.5h-2v1h1V11H6v1h4v-1zM8 3.5A.75.75 0 108.75 4.25.75.75 0 008 3.5z" />
					<path d="M8 15A7 7 0 118 1a7 7 0 010 14zm0-13a6 6 0 100 12A6 6 0 008 2z" />
				</svg>
			</button>
		),
		description,
	};
	const ownLayout = ( p ) => (
		<>
			{ label && p.label }
			{ /* With no description the page has no button. With no label
			     either it shows nothing; the button stays here then, so the
			     block can be seen and selected. */ }
			{ ( ( description || '' ).trim() || ! label ) && (
				<span
					className={
						classesFor( 'toggletip', { align } ) || undefined
					}
				>
					{ p.button }
					<span
						className={
							classesFor( 'toggletip', { element: 'popover' } ) ||
							undefined
						}
					>
						<span
							className={
								classesFor( 'toggletip', {
									element: 'popover-content',
								} ) || undefined
							}
						>
							<div
								className={
									classesFor( 'toggletip', {
										element: 'content',
									} ) || undefined
								}
							>
								<p>{ p.description }</p>
							</div>
						</span>
						<span
							className={
								classesFor( 'toggletip', {
									element: 'caret',
								} ) || undefined
							}
						></span>
					</span>
				</span>
			) }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ tagName: 'span', className: '', layout: ownLayout },
		{ component: 'toggletip', attributes, isSelected }
	);
	const Root = preview?.tagName || 'span';
	const layout =
		typeof preview?.layout === 'function' ? preview.layout : ownLayout;
	const blockProps = useBlockProps( {
		className: preview?.className || undefined,
	} );

	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody
						title={ __( 'Toggletip', 'awt-blocks' ) }
						initialOpen={ true }
					>
						<ComponentNotes
							component="toggletip"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
						{ showLabel && (
							<TextControl
								label={ __( 'Trigger label', 'awt-blocks' ) }
								help={ __(
									'Optional. Shown before the info button.',
									'awt-blocks'
								) }
								value={ label }
								onChange={ ( v ) =>
									setAttributes( { label: v } )
								}
							/>
						) }
						{ showAriaLabel && (
							<TextControl
								label={ __(
									'Trigger accessible name',
									'awt-blocks'
								) }
								help={ __(
									'Read by screen readers.',
									'awt-blocks'
								) }
								value={ ariaLabel }
								onChange={ ( v ) =>
									setAttributes( { ariaLabel: v } )
								}
							/>
						) }
						{ showDescription && (
							<TextareaControl
								label={ __( 'Description', 'awt-blocks' ) }
								help={ __(
									'The text shown in the pop-up. Without it, there is no info button.',
									'awt-blocks'
								) }
								value={ description }
								onChange={ ( v ) =>
									setAttributes( { description: v } )
								}
								rows={ 4 }
							/>
						) }
						{ alignChoices && (
							<SelectControl
								label={ __( 'Placement', 'awt-blocks' ) }
								value={ align }
								options={ withSavedValue(
									alignChoices,
									align,
									PLACEMENT_OPTIONS
								) }
								onChange={ ( v ) =>
									setAttributes( { align: v } )
								}
							/>
						) }
					</PanelBody>
				) }
			</InspectorControls>
			<Root { ...blockProps }>{ layout( parts ) }</Root>
		</>
	);
}
