/**
 * Form: a field to fix is never hidden when the form is sent.
 *
 * A Details in a form can hold fields. When one of them was required and
 * empty and the Details closed, the browser had nowhere to put its message:
 * it sent nothing and said nothing, and the button looked broken.
 *
 * The Details open on the click on the button, before the browser checks the
 * fields; Enter in a field is a click on that button too. Opening them on the
 * field's `invalid` event is too late for Safari, which then shows the field
 * without its message.
 */

document.addEventListener(
	'click',
	( event ) => {
		const button = event.target.closest?.( 'button, input' );
		if (
			button?.type !== 'submit' ||
			! button.form?.matches( '.wp-block-awt-form' )
		) {
			return;
		}
		button.form
			.querySelectorAll( 'details:not( [open] )' )
			.forEach( ( details ) => {
				if ( details.querySelector( ':invalid' ) ) {
					details.open = true;
				}
			} );
	},
	true
);
