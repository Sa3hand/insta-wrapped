import { repairText } from '../../src/parse/text';

describe('repairText', () => {
  it('turns UTF-8 bytes stored as Latin-1 back into Kurdish text', () => {
    expect(repairText('\xd9\x87\xdb\x8e\xda\xa4\xdb\x8c')).toBe('هێڤی');
  });
  it('repairs emoji', () => {
    expect(repairText('Dana \xf0\x9f\x98\x82')).toBe('Dana 😂');
  });
  it('repairs Kurmanji letters', () => {
    expect(repairText('H\xc3\xaav\xc3\xae')).toBe('Hêvî');
  });
  it('leaves text that is already right alone', () => {
    expect(repairText('already fine هێڤی')).toBe('already fine هێڤی');
  });
  it('leaves invalid UTF-8 alone', () => {
    expect(repairText('\xff\xfe')).toBe('\xff\xfe');
  });
  it('handles the empty string', () => {
    expect(repairText('')).toBe('');
  });
});
