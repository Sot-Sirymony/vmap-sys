import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { useFormErrorScope } from './formErrorScope';

const CONTROLS = 'input:not([type="hidden"]):not([aria-hidden="true"]), textarea:not([aria-hidden="true"]), select, [role="combobox"]';

/** What the field holds now, as text: enough to notice that the person changed it. */
function valueOf(field: HTMLElement) {
  return [...field.querySelectorAll<HTMLInputElement>('input, textarea, select')]
    .map((control) => (control.type === 'checkbox' ? String(control.checked) : control.value))
    .join('\n');
}

/**
 * V94 (FR-94-13, NFR-94-01): one form field: its label, the control, a hint and
 * the message of a failed save. `name` is the server's name for the field. The
 * control may be any of the app's (a text box, a MUI Select, an autocomplete),
 * so the field itself marks it invalid and links it to the message.
 */
export function Field({ name, className, htmlFor, children }: Readonly<{ name: string; className?: string; htmlFor?: string; children: ReactNode }>) {
  const { failure, messageFor, register, clearField } = useFormErrorScope();
  const message = messageFor(name);
  const messageId = useId();
  const label = useRef<HTMLLabelElement>(null);
  const failedValue = useRef('');

  useLayoutEffect(() => register(name), [register, name]);

  // Remember what was refused, so that changing it clears the message (FR-94-08).
  useLayoutEffect(() => {
    failedValue.current = label.current ? valueOf(label.current) : '';
  }, [failure]);

  useEffect(() => {
    if (message && label.current && valueOf(label.current) !== failedValue.current) {
      clearField(name);
    }
  });

  useLayoutEffect(() => {
    const control = label.current?.querySelector(CONTROLS);
    if (!message || !control) {
      return undefined;
    }
    const describedBy = control.getAttribute('aria-describedby');
    control.setAttribute('aria-invalid', 'true');
    control.setAttribute('aria-describedby', [describedBy, messageId].filter(Boolean).join(' '));
    return () => {
      control.setAttribute('aria-invalid', 'false');
      if (describedBy) {
        control.setAttribute('aria-describedby', describedBy);
      } else {
        control.removeAttribute('aria-describedby');
      }
    };
  }, [message, messageId]);

  return (
    <label ref={label} htmlFor={htmlFor} className={[className, message && 'field--invalid'].filter(Boolean).join(' ') || undefined}>
      {children}
      {message && (
        <span className="field-error" id={messageId}>
          <CircleAlert size={ICON_SIZE.inline} aria-hidden /> <span>{message}</span>
        </span>
      )}
    </label>
  );
}
