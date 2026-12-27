import { __, sprintf } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl, ToggleControl } from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
	hasComponentNotes,
} from '../shared/component-settings';

const KIND_OPTIONS = [ 'info', 'success', 'warning', 'error' ].map( ( k ) => ( {
	label: k,
	value: k,
} ) );

const VARIANT_OPTIONS = [
	{ value: 'inline', label: __( 'Inline', 'awt-blocks' ) },
	{ value: 'toast', label: __( 'Toast', 'awt-blocks' ) },
];

// The kind as words, read before the title (mirrors render.php).
const KIND_LABELS = {
	info: __( 'Information:', 'awt-blocks' ),
	success: __( 'Success:', 'awt-blocks' ),
	warning: __( 'Warning:', 'awt-blocks' ),
	error: __( 'Error:', 'awt-blocks' ),
};

// Carbon filled-icon SVG paths for the four notification kinds. These match
// the icon names render.php passes to the server-side icon() helper so editor
// and front-end show the same glyphs.
const KIND_ICONS = {
	info: (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 32 32"
			width="20"
			height="20"
			fill="currentColor"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M16,2A14,14,0,1,0,30,16,14,14,0,0,0,16,2Zm0,6a1.5,1.5,0,1,1-1.5,1.5A1.5,1.5,0,0,1,16,8Zm4,16.125H12v-2.25h2.875v-6.75H13v-2.25h4.125v9H20Z" />
		</svg>
	),
	success: (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 32 32"
			width="20"
			height="20"
			fill="currentColor"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M16,2A14,14,0,1,0,30,16,14,14,0,0,0,16,2ZM14,21.5908l-5-5L10.5906,15,14,18.4092,21.41,11l1.5957,1.5859Z" />
		</svg>
	),
	warning: (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 32 32"
			width="20"
			height="20"
			fill="currentColor"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M16,2C8.3,2,2,8.3,2,16s6.3,14,14,14s14-6.3,14-14C30,8.3,23.7,2,16,2z M14.9,8h2.2v11h-2.2V8z M16,25	c-0.8,0-1.5-0.7-1.5-1.5S15.2,22,16,22c0.8,0,1.5,0.7,1.5,1.5S16.8,25,16,25z" />
		</svg>
	),
	error: (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 32 32"
			width="20"
			height="20"
			fill="currentColor"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M16,2A14,14,0,1,0,30,16,14,14,0,0,0,16,2Zm5.4,19L11,10.6,12.6,9,23,19.4Z" />
		</svg>
	),
};

// The close button names its notification, as render.php does.
const closeName = ( title, subtitle ) => {
	const plain = ( html ) => ( html || '' ).replace( /<[^>]*>/g, '' ).trim();
	const subject = plain( title ) || plain( subtitle );
	return subject
		? sprintf(
				/* translators: %s: the notification's title, for example "Connection lost". */
				__( 'Close notification: %s', 'awt-blocks' ),
				subject
		  )
		: __( 'Close notification', 'awt-blocks' );
};

// How each role is announced, as render.php prints it. A note is not.
const LIVE_OF = { alert: 'assertive', status: 'polite', note: undefined };

export default function Edit( { attributes, setAttributes } ) {
	const {
		awtRole,
		kind,
		title,
		subtitle,
		caption,
		lowContrast,
		hideCloseButton,
		variant,
	} = attributes;
	// The Role chosen in the Accessibility panel, or the kind's own.
	const ownRole = kind === 'error' ? 'alert' : 'status';
	const role = awtRole in LIVE_OF ? awtRole : ownRole;
	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out.
	const kindChoices = componentOptions(
		'notification',
		'kind',
		KIND_OPTIONS,
		attributes
	);
	const variantChoices = componentOptions(
		'notification',
		'variant',
		VARIANT_OPTIONS,
		attributes
	);
	const shows = ( setting ) =>
		componentOptions( 'notification', setting, true, attributes ) !== null;
	const showLowContrast = shows( 'lowContrast' );
	const showHideClose = shows( 'hideCloseButton' );

	// A panel with no control and no note left in it is left out.
	const showPanel =
		kindChoices ||
		variantChoices ||
		showLowContrast ||
		showHideClose ||
		hasComponentNotes( 'notification', attributes );

	// The preview asks the active design system for its classes, with the
	// variants render.php passes (src/shared/classes-for.js); an empty answer
	// gives no class attribute.
	const part = ( element ) =>
		classesFor( 'notification', { element, variant } ) || undefined;
	const blockProps = useBlockProps( {
		className:
			classesFor( 'notification', {
				variant,
				kind,
				lowContrast: !! lowContrast,
			} ) || undefined,
	} );

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them. Another design system can arrange the same parts
	// differently through `awt.componentPreview`.
	const parts = {
		icon: (
			<div className={ part( 'icon' ) } aria-hidden="true">
				{ KIND_ICONS[ kind ] || KIND_ICONS.info }
			</div>
		),
		kindLabel: (
			<span className="cds--visually-hidden">
				{ `${ KIND_LABELS[ kind ] || KIND_LABELS.info } ` }
			</span>
		),
		title: (
			<RichText
				identifier="title"
				tagName="span"
				value={ title }
				onChange={ ( v ) => setAttributes( { title: v } ) }
				placeholder={ __( 'Notification title', 'awt-blocks' ) }
				allowedFormats={ [] }
				disableLineBreaks
			/>
		),
		subtitle: (
			<RichText
				identifier="subtitle"
				tagName="span"
				className={ part( 'subtitle' ) }
				value={ subtitle }
				onChange={ ( v ) => setAttributes( { subtitle: v } ) }
				placeholder={ __( 'Subtitle (optional)', 'awt-blocks' ) }
				disableLineBreaks
			/>
		),
		caption:
			variant === 'toast' ? (
				<RichText
					identifier="caption"
					tagName="div"
					className={ part( 'caption' ) }
					value={ caption }
					onChange={ ( v ) => setAttributes( { caption: v } ) }
					placeholder={ __( 'Caption (toast only)', 'awt-blocks' ) }
					disableLineBreaks
				/>
			) : null,
		close: hideCloseButton ? null : (
			<button
				type="button"
				className={ part( 'close-button' ) }
				aria-label={ closeName( title, subtitle ) }
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 32 32"
					width="20"
					height="20"
					fill="currentColor"
					aria-hidden="true"
					focusable="false"
				>
					<path d="M24 9.4L22.6 8 16 14.6 9.4 8 8 9.4l6.6 6.6L8 22.6 9.4 24l6.6-6.6 6.6 6.6 1.4-1.4-6.6-6.6L24 9.4z" />
				</svg>
			</button>
		),
	};
	const ownLayout = ( p ) => (
		<>
			<div className={ part( 'details' ) }>
				{ p.icon }
				<div className={ part( 'text-wrapper' ) }>
					<p className={ part( 'title' ) }>
						{ p.kindLabel }
						{ p.title } { p.subtitle }
					</p>
					{ p.caption }
				</div>
			</div>
			{ p.close }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout },
		{ component: 'notification', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody title={ __( 'Notification', 'awt-blocks' ) }>
						<ComponentNotes
							component="notification"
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
						{ variantChoices && (
							<SelectControl
								label={ __( 'Variant', 'awt-blocks' ) }
								value={ variant }
								options={ withSavedValue(
									variantChoices,
									variant,
									VARIANT_OPTIONS
								) }
								onChange={ ( v ) =>
									setAttributes( { variant: v } )
								}
							/>
						) }
						{ showLowContrast && (
							<ToggleControl
								label={ __( 'Low contrast', 'awt-blocks' ) }
								checked={ lowContrast }
								onChange={ ( v ) =>
									setAttributes( { lowContrast: v } )
								}
							/>
						) }
						{ showHideClose && (
							<ToggleControl
								label={ __(
									'Hide close button',
									'awt-blocks'
								) }
								checked={ hideCloseButton }
								onChange={ ( v ) =>
									setAttributes( { hideCloseButton: v } )
								}
							/>
						) }
					</PanelBody>
				) }
			</InspectorControls>
			<div { ...blockProps } role={ role } aria-live={ LIVE_OF[ role ] }>
				{ layout( parts ) }
			</div>
		</>
	);
}
