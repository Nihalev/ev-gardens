import { estimateDataUrlBytes } from './image-compression';

describe('estimateDataUrlBytes', () => {
  it('should estimate byte length for base64 data URLs accurately', () => {
    // "hello" base64 = "aGVsbG8=" (5 bytes)
    expect(estimateDataUrlBytes('data:text/plain;base64,aGVsbG8=')).toBe(5);
    // "abcd" base64 = "YWJjZA==" (4 bytes)
    expect(estimateDataUrlBytes('data:text/plain;base64,YWJjZA==')).toBe(4);
    // Empty payload
    expect(estimateDataUrlBytes('data:text/plain;base64,')).toBe(0);
  });
});
