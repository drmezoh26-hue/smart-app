'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

interface CustomInputProps {
  type: 'input' | 'select' | 'checkbox' | 'textarea';
  label?: string;
  description?: string;
  placeholder?: string;
  inputType?: 'text' | 'email' | 'password' | 'date' | 'number' | 'tel';
  value?: string | number | boolean;
  onChange?: (value: string | number | boolean) => void;
  onBlur?: () => void;
  options?: { label: string; value: string }[];
  checked?: boolean;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}

export const CustomInput = ({
  type,
  label,
  description,
  placeholder,
  inputType = 'text',
  value,
  onChange,
  onBlur,
  options,
  checked,
  error,
  required,
  disabled
}: CustomInputProps) => {
  const id = label?.toLowerCase().replace(/\s/g, '-');

  if (type === 'checkbox') {
    return (
      <div className='flex items-start space-x-2'>
        <Checkbox
          checked={checked}
          disabled={disabled}
          id={id}
          onCheckedChange={onChange}
        />
        <div className='grid gap-1.5 leading-none'>
          <Label
            className='cursor-pointer font-medium text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70'
            htmlFor={id}
          >
            {label}
          </Label>
          {description && <p className='text-muted-foreground text-sm'>{description}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className='w-full space-y-2'>
      {label && (
        <Label
          className={required ? 'after:ml-0.5 after:text-red-500 after:content-["*"]' : ''}
          htmlFor={id}
        >
          {label}
        </Label>
      )}

      {type === 'select' ? (
        <Select
          disabled={disabled}
          onValueChange={onChange as (value: string) => void}
          value={value as string | undefined}
        >
          <SelectTrigger id={id}>
            <SelectValue placeholder={placeholder || `Select ${label?.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            {options?.map(option => (
              <SelectItem
                key={option.value}
                value={option.value}
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : type === 'textarea' ? (
        <Textarea
          disabled={disabled}
          id={id}
          onBlur={onBlur}
          onChange={e => onChange?.(e.target.value)}
          placeholder={placeholder}
          value={typeof value === 'boolean' ? '' : (value ?? '')}
        />
      ) : (
        <Input
          disabled={disabled}
          id={id}
          onBlur={onBlur}
          onChange={e => onChange?.(e.target.value)}
          placeholder={placeholder}
          type={inputType}
          value={typeof value === 'boolean' ? '' : (value ?? '')}
        />
      )}

      {error && <p className='text-red-500 text-sm'>{error}</p>}
    </div>
  );
};
