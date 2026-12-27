import { __, isRTL } from '@wordpress/i18n';
import { useBlockProps, InspectorControls } from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextControl,
	TextareaControl,
	ToggleControl,
} from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import { iconMaskImage } from '../shared/icon-picker';
import classesFor from '../shared/classes-for';
import defaultLabel from '../shared/default-label';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';
import metadata from './block.json';

// Carbon's `copy` icon — mirrors render.php's `icon( 'copy', 16 )` call.
const CopyIcon = () => (
	<span
		aria-hidden="true"
		style={ {
			display: 'inline-block',
			width: '1rem',
			height: '1rem',
			background: 'currentColor',
			WebkitMaskImage: iconMaskImage( 'copy', [ 32 ] ),
			maskImage: iconMaskImage( 'copy', [ 32 ] ),
			WebkitMaskRepeat: 'no-repeat',
			maskRepeat: 'no-repeat',
			WebkitMaskPosition: 'center',
			maskPosition: 'center',
			WebkitMaskSize: 'contain',
			maskSize: 'contain',
		} }
	/>
);

const VARIANTS = [
	{ label: 'Inline', value: 'inline' },
	{ label: 'Single-line', value: 'single' },
	{ label: 'Multi-line', value: 'multi' },
];

export default function Edit( { attributes, setAttributes } ) {
	const { variant, code, language, copyLabel, copiedLabel, hideCopyBtn } =
		attributes;
	const isInline = variant === 'inline';
	// An emptied label keeps its default, as on the page.
	const copyDefault = defaultLabel(
		metadata,
		'copyLabel',
		__( 'Copy', 'awt-blocks' )
	);
	const copiedDefault = defaultLabel(
		metadata,
		'copiedLabel',
		__( 'Copied', 'awt-blocks' )
	);

	// The variants this sidebar offers, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves the control out.
	const variantChoices = componentOptions(
		'code-snippet',
		'variant',
		VARIANTS,
		attributes
	);

	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js). An empty answer leaves
	// the class attribute out.
	const blockProps = useBlockProps( {
		className: classesFor( 'code-snippet', { variant } ) || undefined,
	} );
	const copyClasses = isInline
		? classesFor( 'code-snippet', { element: 'copy-button-inline' } )
		: classesFor( 'code-snippet', { element: 'copy-button' } );

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them. Another design system can arrange the same parts
	// differently through `awt.componentPreview`. `code` is the code alone,
	// `box` the scrolling box around it, which an inline snippet does not
	// have, and `copy` the Copy button in Carbon's tooltip container, as on
	// the page, where it opens with the "Copied" text after a copy; here it
	// stays closed. Code reads left to right in every language, on the box
	// or, inline, on the code itself.
	const codePart = <code dir={ isInline ? 'ltr' : undefined }>{ code }</code>;
	const besideButton = isRTL() ? 'right' : 'left';
	const copyPart = hideCopyBtn ? null : (
		<span
			className={ `cds--popover-container cds--popover--caret cds--popover--high-contrast cds--popover--${
				isInline ? 'bottom' : besideButton
			} cds--tooltip cds--icon-tooltip awt-snippet-copy` }
		>
			<button
				type="button"
				className={ copyClasses || undefined }
				aria-label={ copyLabel.trim() || copyDefault }
				onClick={ ( e ) => e.preventDefault() }
			>
				<CopyIcon />
			</button>
			<span className="cds--popover" aria-hidden="true">
				<span className="cds--popover-content cds--tooltip-content">
					{ copiedLabel.trim() || copiedDefault }
				</span>
				<span className="cds--popover-caret" />
			</span>
		</span>
	);
	const parts = {
		code: codePart,
		box: isInline ? null : (
			<div
				className={
					classesFor( 'code-snippet', { element: 'container' } ) ||
					undefined
				}
				tabIndex={ 0 }
				dir="ltr"
			>
				<pre>{ codePart }</pre>
			</div>
		),
		copy: copyPart,
	};
	// Mirrors render.php: the code, in its box unless inline, then the Copy
	// button.
	const ownLayout = ( p ) => (
		<>
			{ isInline ? p.code : p.box }
			{ p.copy }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout },
		{ component: 'code-snippet', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Code snippet', 'awt-blocks' ) }
					initialOpen={ true }
				>
					<ComponentNotes
						component="code-snippet"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					{ variantChoices && (
						<SelectControl
							label={ __( 'Variant', 'awt-blocks' ) }
							value={ variant }
							options={ withSavedValue(
								variantChoices,
								variant,
								VARIANTS
							) }
							onChange={ ( v ) =>
								setAttributes( { variant: v } )
							}
						/>
					) }
					<TextControl
						label={ __( 'Code language', 'awt-blocks' ) }
						value={ language }
						onChange={ ( v ) => setAttributes( { language: v } ) }
						help={ __(
							'A short code like “js” or “php”. Not shown on the page; a syntax highlighting script can use it.',
							'awt-blocks'
						) }
					/>
					<TextareaControl
						label={ __( 'Code', 'awt-blocks' ) }
						value={ code }
						onChange={ ( v ) => setAttributes( { code: v } ) }
						rows={ 8 }
					/>
					<ToggleControl
						label={ __( 'Hide copy button', 'awt-blocks' ) }
						checked={ hideCopyBtn }
						onChange={ ( v ) =>
							setAttributes( { hideCopyBtn: v } )
						}
					/>
					<TextControl
						label={ __( 'Copy button label', 'awt-blocks' ) }
						value={ copyLabel }
						placeholder={ copyDefault }
						onChange={ ( v ) => setAttributes( { copyLabel: v } ) }
					/>
					<TextControl
						label={ __(
							'Label shown after copying',
							'awt-blocks'
						) }
						value={ copiedLabel }
						placeholder={ copiedDefault }
						onChange={ ( v ) =>
							setAttributes( { copiedLabel: v } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>{ layout( parts ) }</div>
		</>
	);
}
