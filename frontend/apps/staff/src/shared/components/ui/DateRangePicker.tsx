import React from 'react';
import { DateRangePicker as SharedDateRangePicker, type DateRangePickerProps } from '@thunderfood/ui';

export const DateRangePicker: React.FC<Omit<DateRangePickerProps, 'variant'>> = (props) => (
  <SharedDateRangePicker {...props} variant="rounded" />
);
