import { useStore } from '@tanstack/react-form';

import { Checkbox } from '@/components/ui/checkbox';
import { FieldDescription, FieldLabel } from '@/components/ui/field';
import {
  createFormField,
  FormField,
  FormFieldError,
  FormFieldSet,
  useFieldContext
} from '@/components/ui/form-context';

interface CheckboxFieldProps {
  label: string;
  description?: string;
}

export function CheckboxField({ label, description }: CheckboxFieldProps) {
  const field = useFieldContext();
  const isTouched = useStore(field.store, s => s.meta.isTouched);
  const isValid = useStore(field.store, s => s.meta.isValid);
  const value = useStore(field.store, s => s.value) as boolean;

  return (
    <FormFieldSet>
      <FormField orientation='horizontal'>
        <Checkbox
          aria-invalid={isTouched && !isValid}
          checked={value}
          onCheckedChange={checked => {
            field.handleChange(checked as boolean);
            field.handleBlur();
          }}
        />
        <div className='flex flex-1 flex-col gap-1.5 leading-snug'>
          <FieldLabel className='leading-none'>{label}</FieldLabel>
          {description && <FieldDescription>{description}</FieldDescription>}
          <FormFieldError />
        </div>
      </FormField>
    </FormFieldSet>
  );
}

export const FormCheckboxField = createFormField(CheckboxField);
