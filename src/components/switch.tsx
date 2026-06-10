'use client';

import { useEffect, useState } from 'react';

import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';

export interface WorkingDay {
  day: string;
  startTime?: string;
  closeTime?: string;
}

interface SwitchProps {
  data: { label: string; value: string }[];
  onChange?: (schedule: WorkingDay[]) => void;
  defaultSchedule?: WorkingDay[];
}

export const WorkingScheduleInput = ({ data, onChange, defaultSchedule = [] }: SwitchProps) => {
  const [workSchedule, setWorkSchedule] = useState<WorkingDay[]>(defaultSchedule);

  useEffect(() => {
    if (onChange) {
      onChange(workSchedule);
    }
  }, [workSchedule, onChange]);

  const handleChange = (day: string, field: keyof WorkingDay | true, value?: string) => {
    setWorkSchedule(prevDays => {
      const dayExist = prevDays.find(d => d.day === day);

      if (dayExist) {
        // Update existing day
        if (field === true) {
          // Toggle off: remove the day
          return prevDays.filter(d => d.day !== day);
        }
        return prevDays.map(d => (d.day === day ? { ...d, [field as string]: value } : d));
      }

      // Add new day if toggled on
      if (field === true) {
        return [...prevDays, { day, startTime: '09:00', closeTime: '17:00' }];
      }

      // Add new day with specific field update
      return [...prevDays, { day, [field as string]: value }];
    });
  };

  const isDayWorking = (day: string) => {
    return workSchedule.some(d => d.day === day);
  };

  const getDaySchedule = (day: string) => {
    return workSchedule.find(d => d.day === day);
  };

  return (
    <div className='space-y-2'>
      <Label>Working Schedule</Label>
      <div className='rounded-lg border'>
        {data?.map(el => {
          const isWorking = isDayWorking(el.value);
          const schedule = getDaySchedule(el.value);

          return (
            <div
              className='flex w-full flex-wrap items-center gap-4 border-t border-t-gray-200 px-4 py-3 first:border-t-0'
              key={el.label}
            >
              <div className='flex min-w-30 items-center gap-3'>
                <Switch
                  checked={isWorking}
                  className='data-[state=checked]:bg-blue-600'
                  id={el.value}
                  onCheckedChange={_checked => handleChange(el.value, true)}
                />
                <Label
                  className='w-20 cursor-pointer font-medium capitalize'
                  htmlFor={el.value}
                >
                  {el.value}
                </Label>
              </div>

              {!isWorking && <span className='pl-10 text-gray-400 text-sm italic'>Not working on this day</span>}

              {isWorking && (
                <div className='flex flex-1 flex-wrap items-center gap-3'>
                  <div className='flex items-center gap-2'>
                    <Label className='text-gray-600 text-sm'>From:</Label>
                    <Input
                      className='w-28'
                      defaultValue={schedule?.startTime || '09:00'}
                      onChange={e => handleChange(el.value, 'startTime', e.target.value)}
                      type='time'
                    />
                  </div>
                  <div className='flex items-center gap-2'>
                    <Label className='text-gray-600 text-sm'>To:</Label>
                    <Input
                      className='w-28'
                      defaultValue={schedule?.closeTime || '17:00'}
                      onChange={e => handleChange(el.value, 'closeTime', e.target.value)}
                      type='time'
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
