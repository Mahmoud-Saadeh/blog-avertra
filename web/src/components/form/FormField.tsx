import { type ComponentProps, useId } from 'react';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

export interface FormFieldProps extends ComponentProps<typeof Input> {
  label: string;
  name: string;
  description?: string;
  error?: string;
}

/** shadcn Field + Input with the label, hint and error wired to the input for screen readers. */
export function FormField({ label, description, error, ...props }: FormFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const hint = error ?? description;
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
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
