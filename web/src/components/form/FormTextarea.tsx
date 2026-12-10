import { type ComponentProps, useId } from 'react';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';

export interface FormTextareaProps extends ComponentProps<typeof Textarea> {
  label: string;
  name: string;
  description?: string;
  error?: string;
}

/** FormField's multi-line twin: shadcn Field + Textarea with label, hint and error wired up. */
export function FormTextarea({ label, description, error, ...props }: FormTextareaProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const hint = error ?? description;
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint ? hintId : undefined}
        {...props}
      />
      {error ? (
        <FieldError id={hintId}>{error}</FieldError>
      ) : (
        description && <FieldDescription id={hintId}>{description}</FieldDescription>
      )}
    </Field>
  );
}
