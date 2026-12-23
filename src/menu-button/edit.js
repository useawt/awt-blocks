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
	ToggleControl,
	Button as WPButton,
} from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
	hasComponentNotes,
} from '../shared/component-settings';

const KIND_OPTIONS = [
	{ label: 'Primary', value: 'primary' },
	{ label: 'Secondary', value: 'secondary' },
	{ label: 'Tertiary', value: 'tertiary' },
	{ label: 'Ghost', value: 'ghost' },
];

const SIZE_OPTIONS = [
	{ label: 'Small (sm)', value: 'sm' },
	{ label: 'Medium (md)', value: 'md' },
	{ label: 'Large (lg)', value: 'lg' },
];

const ALIGN_OPTIONS = [
	{ label: 'Bottom', value: 'bottom' },
	{ label: 'Bottom start', value: 'bottom-start' },
	{ label: 'Bottom end', value: 'bottom-end' },
	{ label: 'Top', value: 'top' },
	{ label: 'Top start', value: 'top-start' },
	{ label: 'Top end', value: 'top-end' },
];

export default function Edit( { attributes, setAttributes } ) {
	const { label, kind, size, menuAlignment, disabled, items } = attributes;

	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out;
	// a panel with no control and no note left in it is left out.
	const options = ( setting, own ) =>
		componentOptions( 'menu-button', setting, own, attributes );
	const kindChoices = options( 'kind', KIND_OPTIONS );
	const sizeChoices = options( 'size', SIZE_OPTIONS );
	const alignChoices = options( 'menuAlignment', ALIGN_OPTIONS );
	const showDisabled = options( 'disabled', true ) !== null;
	const showPanel =
		kindChoices ||
		sizeChoices ||
		alignChoices ||
		showDisabled ||
		hasComponentNotes( 'menu-button', attributes );

	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js). An empty answer leaves
	// the class attribute out.
	const itemClass = classesFor( 'menu-button', { element: 'menu-item' } );
	const isCarbonItem = itemClass.split( ' ' ).includes( 'cds--menu-item' );

	// Use `cds--btn__icon` class (matches render.php's `icon( 'chevron-down',
	// 16, 'cds--btn__icon' )`) so the chevron picks up Carbon's
	// margin-inline-start: 0.5rem and the 180-deg rotate-on-open transition
	// rule. No inline marginLeft.
	const ownIcon = (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 16 16"
			width="16"
			height="16"
			fill="currentColor"
			aria-hidden="true"
			focusable="false"
			className="cds--btn__icon"
		>
			<path d="M8 11L3 6l.7-.7L8 9.6l4.3-4.3.7.7z" />
		</svg>
	);
	// Another design system can draw its own arrow through
	// `awt.componentPreview`; null leaves it out.
	const parts = applyFilters(
		'awt.componentPreview',
		{ icon: ownIcon },
		{ component: 'menu-button', attributes }
	);
	const shownIcon = parts && 'icon' in parts ? parts.icon : ownIcon;

	const setItem = ( idx, patch ) => {
		const next = items.map( ( it, i ) =>
			i === idx ? { ...it, ...patch } : it
		);
		setAttributes( { items: next } );
	};
	const addItem = () =>
		setAttributes( {
			items: [ ...items, { label: 'New item', value: '', link: '' } ],
		} );
	const removeItem = ( idx ) =>
		setAttributes( { items: items.filter( ( _, i ) => i !== idx ) } );

	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody title={ __( 'Menu button', 'awt-blocks' ) }>
						<ComponentNotes
							component="menu-button"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
						{ kindChoices && (
							<SelectControl
								label={ __( 'Kind', 'awt-blocks' ) }
								value={ kind }
								options={ withSavedValue(
									kindChoices,
									kind,
									KIND_OPTIONS
								) }
								onChange={ ( v ) =>
									setAttributes( { kind: v } )
								}
							/>
						) }
						{ sizeChoices && (
							<SelectControl
								label={ __( 'Size', 'awt-blocks' ) }
								value={ size }
								options={ withSavedValue(
									sizeChoices,
									size,
									SIZE_OPTIONS
								) }
								onChange={ ( v ) =>
									setAttributes( { size: v } )
								}
							/>
						) }
						{ alignChoices && (
							<SelectControl
								label={ __( 'Menu alignment', 'awt-blocks' ) }
								value={ menuAlignment }
								options={ withSavedValue(
									alignChoices,
									menuAlignment,
									ALIGN_OPTIONS
								) }
								onChange={ ( v ) =>
									setAttributes( { menuAlignment: v } )
								}
							/>
						) }
						{ showDisabled && (
							<ToggleControl
								label={ __( 'Disabled', 'awt-blocks' ) }
								checked={ disabled }
								onChange={ ( v ) =>
									setAttributes( { disabled: v } )
								}
							/>
						) }
					</PanelBody>
				) }
				<PanelBody title={ __( 'Items', 'awt-blocks' ) }>
					{ items.map( ( item, idx ) => (
						<div
							key={ idx }
							style={ {
								borderTop: idx ? '1px solid #ddd' : 'none',
								paddingTop: 12,
								marginTop: 12,
							} }
						>
							<TextControl
								label={ __( 'Label', 'awt-blocks' ) }
								value={ item.label }
								onChange={ ( v ) =>
									setItem( idx, { label: v } )
								}
							/>
							<TextControl
								label={ __( 'Link (optional)', 'awt-blocks' ) }
								help={ __(
									'Where this item takes visitors. Leave it empty if the item runs an action instead, then fill in Value.',
									'awt-blocks'
								) }
								value={ item.link || '' }
								onChange={ ( v ) =>
									setItem( idx, { link: v } )
								}
							/>
							<TextControl
								label={ __( 'Value', 'awt-blocks' ) }
								value={ item.value }
								onChange={ ( v ) =>
									setItem( idx, { value: v } )
								}
							/>
							<ToggleControl
								label={ __( 'Disabled', 'awt-blocks' ) }
								checked={ !! item.disabled }
								onChange={ ( v ) =>
									setItem( idx, { disabled: v } )
								}
							/>
							<WPButton
								isDestructive
								isSmall
								onClick={ () => removeItem( idx ) }
							>
								{ __( 'Remove', 'awt-blocks' ) }
							</WPButton>
						</div>
					) ) }
					<WPButton
						variant="secondary"
						onClick={ addItem }
						style={ { marginTop: 12 } }
					>
						{ __( 'Add item', 'awt-blocks' ) }
					</WPButton>
				</PanelBody>
			</InspectorControls>
			<div { ...useBlockProps( { className: 'awt-block-wrap' } ) }>
				<div className={ classesFor( 'menu-button' ) || undefined }>
					<button
						type="button"
						className={
							classesFor( 'menu-button', {
								element: 'trigger',
								kind,
								size,
							} ) || undefined
						}
						disabled={ disabled }
						aria-haspopup="menu"
						aria-expanded="false"
						// A preview: out of the Tab order, so a new menu button
						// puts the cursor in its label.
						tabIndex={ -1 }
					>
						<RichText
							identifier="label"
							tagName="span"
							value={ label }
							onChange={ ( v ) => setAttributes( { label: v } ) }
							placeholder={ __( 'Menu label', 'awt-blocks' ) }
							allowedFormats={ [] }
							disableLineBreaks
						/>
						{ shownIcon }
					</button>
					<ul
						className={
							classesFor( 'menu-button', {
								element: 'menu',
								menuAlignment,
							} ) || undefined
						}
						role="menu"
						aria-label={ label }
						hidden
					>
						{ items.map( ( item, idx ) => (
							<li
								key={ idx }
								className={
									item.disabled && isCarbonItem
										? `${ itemClass } cds--menu-item--disabled`
										: itemClass || undefined
								}
								role="none"
							>
								<button
									type="button"
									className={
										classesFor( 'menu-button', {
											element: 'menu-item-button',
										} ) || undefined
									}
									role="menuitem"
									tabIndex={ -1 }
									aria-disabled={ item.disabled || undefined }
									data-value={ item.value }
								>
									{ item.label }
								</button>
							</li>
						) ) }
					</ul>
				</div>
			</div>
		</>
	);
}
