import { FieldValuePipe } from './field-value.pipe';

describe('FieldValuePipe', () => {
  const pipe = new FieldValuePipe();

  it('shows a dash when the value is missing', () => {
    expect(pipe.transform(null)).toBe('-');
    expect(pipe.transform(undefined)).toBe('-');
    expect(pipe.transform('')).toBe('-');
  });

  it('shows booleans, false included', () => {
    expect(pipe.transform(false)).toBe('false');
    expect(pipe.transform(true)).toBe('true');
  });

  it('shows numbers, 0 included', () => {
    expect(pipe.transform(0)).toBe('0');
    expect(pipe.transform(12.5)).toBe('12.5');
    expect(pipe.transform('0.0')).toBe('0.0');
  });

  it('shows text as it is', () => {
    expect(pipe.transform('abc')).toBe('abc');
  });
});
