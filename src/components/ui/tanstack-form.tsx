import { createFormHook } from '@tanstack/react-form';
import type { VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { Button, type buttonVariants } from '@/components/ui/button';
import {
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldTitle
} from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { cn } from '@/lib/utils';

import {
  CheckboxField,
  FileUploadField,
  FormCheckboxField,
  FormFileUploadField,
  FormRadioGroupField,
  FormSelectField,
  FormSliderField,
  FormSwitchField,
  FormTextareaField,
  FormTextField,
  RadioGroupField,
  SelectField,
  SliderField,
  SwitchField,
  TextareaField,
  TextField
} from './fields';
import {
  FormField,
  FormFieldError,
  FormFieldSet,
  fieldContext,
  formContext,
  TextArea,
  useFormContext,
  type WithTypedName
} from './form-context';

// ---------------------------------------------------------------------------
// Form-level components (used as form.ComponentName)
// ---------------------------------------------------------------------------

function Form({
  children,
  ...props
}: Omit<React.ComponentPropsWithoutRef<'form'>, 'onSubmit' | 'noValidate'> & {
  children?: React.ReactNode;
}) {
  const form = useFormContext();
  const handleSubmit = React.useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      e.stopPropagation();
      form.handleSubmit();
    },
    [form]
  );
  return (
    <form
      className={cn('mx-auto flex w-full flex-col gap-2 p-2 md:p-5', props.className)}
      noValidate
      onSubmit={handleSubmit}
      {...props}
    >
      {children}
    </form>
  );
}

function SubmitButton({
  children,
  className,
  size,
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants>) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={state => [state.canSubmit, state.isSubmitting] as const}>
      {([canSubmit]) => (
        <Button
          className={className}
          disabled={!canSubmit}
          size={size}
          type='submit'
          {...props}
        >
          {children}
        </Button>
      )}
    </form.Subscribe>
  );
}

function SubscribeButton({ label }: { label: string }) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={state => state.isSubmitting}>
      {isSubmitting => (
        <Button
          disabled={isSubmitting}
          type='submit'
        >
          {label}
        </Button>
      )}
    </form.Subscribe>
  );
}
function StepButton({
  label,
  handleMovement,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    label: React.ReactNode | string;
    handleMovement: () => void;
  }) {
  return (
    <Button
      onClick={handleMovement}
      size='sm'
      type='button'
      variant='ghost'
      {...props}
    >
      {label}
    </Button>
  );
}

// ---------------------------------------------------------------------------
// Hook creation
// ---------------------------------------------------------------------------

const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    // Structural (for custom fields via AppField escape hatch)
    Field: FormField,
    FieldError: FormFieldError,
    FieldSet: FormFieldSet,
    FieldContent,
    FieldDescription,
    FieldGroup,
    TextArea,
    FieldLabel,
    FieldLegend,
    FieldSeparator,
    FieldTitle,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    // Base field components (for AppField render-prop pattern)
    TextField,
    TextareaField,
    SelectField,
    CheckboxField,
    SwitchField,
    RadioGroupField,
    SliderField,
    FileUploadField
  },
  formComponents: {
    // Layout & actions
    Form,
    SubmitButton,
    StepButton,
    SubscribeButton,
    FieldLegend,
    FieldDescription,
    FieldSeparator,
    // Composed field components (flat API — convenience pattern)
    // These allow form.TextField, form.SelectField, etc.
    // For type-safe field names, use form.AppField render-prop instead.
    TextField: FormTextField,
    TextareaField: FormTextareaField,
    SelectField: FormSelectField,
    CheckboxField: FormCheckboxField,
    SwitchField: FormSwitchField,
    RadioGroupField: FormRadioGroupField,
    SliderField: FormSliderField,
    FileUploadField: FormFileUploadField
  }
});

// ---------------------------------------------------------------------------
// Type-safe field names — useFormFields
// ---------------------------------------------------------------------------

/**
 * Returns all composed field components with type-safe `name` props.
 * Pass your form's value type (or `z.infer<typeof schema>`) to narrow names.
 *
 * @example
 * ```tsx
 * type FormValues = z.infer<typeof mySchema>;
 * const form = useAppForm({ defaultValues: {...} as FormValues, ... });
 * const { FormTextField, FormSelectField } = useFormFields<FormValues>();
 *
 * <FormTextField name="email" />  // ✅ autocomplete + type check
 * <FormTextField name="typo" />   // ❌ TypeScript error!
 * ```
 */
function useFormFields<TValues extends Record<string, unknown>>() {
  type Typed<C> = WithTypedName<C, TValues>;
  return {
    FormTextField: FormTextField as unknown as Typed<typeof FormTextField>,
    FormTextareaField: FormTextareaField as unknown as Typed<typeof FormTextareaField>,
    FormSelectField: FormSelectField as unknown as Typed<typeof FormSelectField>,
    FormCheckboxField: FormCheckboxField as unknown as Typed<typeof FormCheckboxField>,
    FormSwitchField: FormSwitchField as unknown as Typed<typeof FormSwitchField>,
    FormRadioGroupField: FormRadioGroupField as unknown as Typed<typeof FormRadioGroupField>,
    FormSliderField: FormSliderField as unknown as Typed<typeof FormSliderField>,
    FormFileUploadField: FormFileUploadField as unknown as Typed<typeof FormFileUploadField>
  };
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export type {
  FieldConfig,
  FieldListenerConfig,
  FieldValidatorConfig,
  WithTypedName
} from './form-context';
export {
  createFormField,
  FormErrors,
  FormField,
  FormFieldError,
  FormFieldSet,
  revalidateLogic,
  scrollToFirstError,
  typedField,
  useFieldContext,
  useFormContext
} from './form-context';

export { useAppForm, useFormFields, withFieldGroup, withForm };
