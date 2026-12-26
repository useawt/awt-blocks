import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextControl,
	TextareaControl,
	ToggleControl,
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

export default function Edit( { attributes, setAttributes, isSelected } ) {
	const {
		description,
		align,
		defaultOpen,
		enterDelayMs,
		leaveDelayMs,
		triggerText,
	} = attributes;
	const hasDescription = !! ( description || '' ).trim();

	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out, and a
	// panel with no control and no note left in it is left out.
	const shows = ( setting ) =>
		componentOptions( 'tooltip', setting, true, attributes ) !== null;
	const showDescription = shows( 'description' );
	const showDefaultOpen = shows( 'defaultOpen' );
	const showEnterDelay = shows( 'enterDelayMs' );
	const showLeaveDelay = shows( 'leaveDelayMs' );
	const alignChoices = componentOptions(
		'tooltip',
		'align',
		PLACEMENT_OPTIONS,
		attributes
	);
	const showPanel =
		showDescription ||
		alignChoices ||
		showDefaultOpen ||
		hasComponentNotes( 'tooltip', attributes );

	// The preview's parts, and free's own arrangement of them, which mirrors
	// render.php. Every class comes from the active design system, with the
	// variants render.php passes (src/shared/classes-for.js); an empty answer
	// leaves the attribute out. Another design system can arrange the same
	// parts differently, in a root of its own, through `awt.componentPreview`.
	// With no description the page shows the text alone, with nothing to open.
	const parts = {
		trigger: (
			<RichText
				identifier="triggerText"
				tagName="span"
				className={
					( hasDescription &&
						classesFor( 'tooltip', { element: 'trigger' } ) ) ||
					undefined
				}
				value={ triggerText }
				onChange={ ( v ) => setAttributes( { triggerText: v } ) }
				placeholder={ __( 'Trigger text', 'awt-blocks' ) }
				allowedFormats={ [ 'core/bold', 'core/italic' ] }
				tabIndex={ 0 }
				disableLineBreaks
			/>
		),
		// Reveal the tooltip while the block is selected so the author can
		// preview the chosen alignment (positioned via the editor-only CSS
		// keyed on data-placement). On the front-end it stays hover/focus
		// triggered.
		content: (
			<span
				className={
					classesFor( 'tooltip', { element: 'content' } ) || undefined
				}
				role="tooltip"
				data-placement={ align }
				hidden={ ! hasDescription || ( ! isSelected && ! defaultOpen ) }
			>
				{ description }
			</span>
		),
		description,
	};
	const ownLayout = ( p ) => (
		<span className={ classesFor( 'tooltip', { align } ) || undefined }>
			{ p.trigger }
			{ p.content }
		</span>
	);
	const own = {
		tagName: 'div',
		className: 'awt-block-wrap',
		layout: ownLayout,
	};
	const preview = applyFilters( 'awt.componentPreview', own, {
		component: 'tooltip',
		attributes,
		isSelected,
	} );
	const Root = preview?.tagName || own.tagName;
	const layout =
		typeof preview?.layout === 'function' ? preview.layout : ownLayout;
	const blockProps = useBlockProps( {
		className: ( preview?.className ?? own.className ) || undefined,
	} );

	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody title={ __( 'Tooltip', 'awt-blocks' ) }>
						<ComponentNotes
							component="tooltip"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
						{ showDescription && (
							<TextareaControl
								label={ __( 'Description', 'awt-blocks' ) }
								help={ __(
									'The hint shown on hover, focus or tap. Without it, the text is plain.',
									'awt-blocks'
								) }
								value={ description }
								onChange={ ( v ) =>
									setAttributes( { description: v } )
								}
							/>
						) }
						{ alignChoices && (
							<SelectControl
								label={ __( 'Alignment', 'awt-blocks' ) }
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
						{ showDefaultOpen && (
							<ToggleControl
								label={ __( 'Open by default', 'awt-blocks' ) }
								checked={ defaultOpen }
								onChange={ ( v ) =>
									setAttributes( { defaultOpen: v } )
								}
							/>
						) }
					</PanelBody>
				) }
				{ ( showEnterDelay || showLeaveDelay ) && (
					<PanelBody
						title={ __( 'Delays (ms)', 'awt-blocks' ) }
						initialOpen={ false }
					>
						{ showEnterDelay && (
							<TextControl
								label={ __( 'Show delay', 'awt-blocks' ) }
								type="number"
								value={ enterDelayMs }
								onChange={ ( v ) =>
									setAttributes( {
										enterDelayMs: Number( v ) || 0,
									} )
								}
							/>
						) }
						{ showLeaveDelay && (
							<TextControl
								label={ __( 'Hide delay', 'awt-blocks' ) }
								type="number"
								value={ leaveDelayMs }
								onChange={ ( v ) =>
									setAttributes( {
										leaveDelayMs: Number( v ) || 0,
									} )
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
