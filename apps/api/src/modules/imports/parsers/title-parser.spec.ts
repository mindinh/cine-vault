import {
  DEFAULT_CLEANER_CONFIG,
  DEFAULT_EXTRACTOR_CONFIG,
  applyTitleCase,
  parseCurrencyValue,
  runImportPipeline,
  validateSafeRegex,
} from './title-parser';

describe('Composable Excel Title Parser & Pipeline', () => {
  it('parses packed Vietnamese Blu-ray seller title accurately', () => {
    const result = runImportPipeline(
      {
        rawCells: {
          Title: 'B7074.OTHER MOMMY 2026 NGƯỜI MẸ BÓNG TỐI 2D25G (TRUE-HD 7.1.4 DOLBY ATMOS)',
        },
        mapped: {
          title: 'B7074.OTHER MOMMY 2026 NGƯỜI MẸ BÓNG TỐI 2D25G (TRUE-HD 7.1.4 DOLBY ATMOS)',
        },
      },
      {
        extractors: DEFAULT_EXTRACTOR_CONFIG,
        cleaners: DEFAULT_CLEANER_CONFIG,
      },
    );

    expect(result.rawTitle).toBe(
      'B7074.OTHER MOMMY 2026 NGƯỜI MẸ BÓNG TỐI 2D25G (TRUE-HD 7.1.4 DOLBY ATMOS)',
    );
    expect(result.catalogNumber).toBe('B7074');
    expect(result.title).toBe('Other Mommy');
    expect(result.releaseYear).toBe(2026);
    expect(result.vietnameseTitle).toBe('Người Mẹ Bóng Tối');
    expect(result.format).toBe('2D 25G');
    expect(result.audioSpec).toBe('TRUE-HD 7.1.4 DOLBY ATMOS');
    expect(result.parseConfidence).toBe('high');
    expect(result.parseWarnings).toEqual([]);
  });

  it('handles multi-year titles by keeping the title year and extracting releaseYear', () => {
    const result = runImportPipeline(
      {
        rawCells: {
          Title: 'B1002.BLADE RUNNER 2049 2017 TỘI PHẠM NHÂN BẢN 4K66G (DOLBY VISION ATMOS)',
        },
        mapped: {
          title: 'B1002.BLADE RUNNER 2049 2017 TỘI PHẠM NHÂN BẢN 4K66G (DOLBY VISION ATMOS)',
        },
      },
      {
        extractors: DEFAULT_EXTRACTOR_CONFIG,
        cleaners: DEFAULT_CLEANER_CONFIG,
      },
    );

    expect(result.catalogNumber).toBe('B1002');
    expect(result.title).toBe('Blade Runner 2049');
    expect(result.releaseYear).toBe(2017);
    expect(result.vietnameseTitle).toBe('Tội Phạm Nhân Bản');
    expect(result.format).toBe('4K 66G');
    expect(result.audioSpec).toBe('DOLBY VISION ATMOS');
  });

  it('parses English-only title with disc format and catalog prefix', () => {
    const result = runImportPipeline(
      {
        rawCells: { Title: 'A001.OPPENHEIMER 2023 4K100G' },
        mapped: { title: 'A001.OPPENHEIMER 2023 4K100G' },
      },
      {
        extractors: DEFAULT_EXTRACTOR_CONFIG,
        cleaners: DEFAULT_CLEANER_CONFIG,
      },
    );

    expect(result.catalogNumber).toBe('A001');
    expect(result.title).toBe('Oppenheimer');
    expect(result.releaseYear).toBe(2023);
    expect(result.vietnameseTitle).toBeNull();
    expect(result.format).toBe('4K 100G');
  });

  it('preserves intentionally mixed-case titles while converting ALL CAPS Vietnamese', () => {
    expect(applyTitleCase('Dune: Part Two')).toBe('Dune: Part Two');
    expect(applyTitleCase('NGƯỜI MẸ BÓNG TỐI')).toBe('Người Mẹ Bóng Tối');
    expect(applyTitleCase('TÂM TRẠNG KHI YÊU')).toBe('Tâm Trạng Khi Yêu');
  });

  it('separates edition and audio parenthetical groups cleanly', () => {
    const result = runImportPipeline(
      {
        rawCells: {
          Title: 'C012.THE LORD OF THE RINGS 2001 (EXTENDED CUT) 4K100G (DTS-HD MA 7.1)',
        },
        mapped: {
          title: 'C012.THE LORD OF THE RINGS 2001 (EXTENDED CUT) 4K100G (DTS-HD MA 7.1)',
        },
      },
      {
        extractors: DEFAULT_EXTRACTOR_CONFIG,
        cleaners: DEFAULT_CLEANER_CONFIG,
      },
    );

    expect(result.catalogNumber).toBe('C012');
    expect(result.title).toBe('The Lord Of The Rings');
    expect(result.releaseYear).toBe(2001);
    expect(result.edition).toBe('EXTENDED CUT');
    expect(result.format).toBe('4K 100G');
    expect(result.audioSpec).toBe('DTS-HD MA 7.1');
  });

  it('supports DelimiterExtractor and CustomRegexExtractor named capture groups', () => {
    const delim = runImportPipeline(
      {
        rawCells: { Raw: 'D09 | Dune: Part Two | 2024 | 4K UHD | Dolby Atmos' },
        mapped: { title: 'D09 | Dune: Part Two | 2024 | 4K UHD | Dolby Atmos' },
      },
      {
        extractors: {
          ...DEFAULT_EXTRACTOR_CONFIG,
          smartDiscTitle: { ...DEFAULT_EXTRACTOR_CONFIG.smartDiscTitle, enabled: false },
          delimiterSplit: {
            enabled: true,
            sourceHeader: 'Raw',
            delimiter: '|',
            targets: ['catalogNumber', 'title', 'releaseYear', 'format', 'audioSpec'],
          },
        },
        cleaners: DEFAULT_CLEANER_CONFIG,
      },
    );

    expect(delim.catalogNumber).toBe('D09');
    expect(delim.title).toBe('Dune: Part Two');
    expect(delim.releaseYear).toBe(2024);
    expect(delim.format).toBe('4K UHD');
    expect(delim.audioSpec).toBe('Dolby Atmos');

    const regexResult = runImportPipeline(
      {
        rawCells: { Line: '[K88] Interstellar (2014) {Remux}' },
        mapped: { title: '[K88] Interstellar (2014) {Remux}' },
      },
      {
        extractors: {
          ...DEFAULT_EXTRACTOR_CONFIG,
          smartDiscTitle: { ...DEFAULT_EXTRACTOR_CONFIG.smartDiscTitle, enabled: false },
          customRegex: {
            enabled: true,
            sourceHeader: 'Line',
            pattern:
              '^\\[(?<catalogNumber>[A-Z0-9]+)\\]\\s+(?<title>.+?)\\s+\\((?<releaseYear>\\d{4})\\)\\s+\\{(?<format>[^}]+)\\}$',
          },
        },
        cleaners: DEFAULT_CLEANER_CONFIG,
      },
    );

    expect(regexResult.catalogNumber).toBe('K88');
    expect(regexResult.title).toBe('Interstellar');
    expect(regexResult.releaseYear).toBe(2014);
    expect(regexResult.format).toBe('Remux');
  });

  it('rejects ReDoS nested quantifier patterns and invalid regex syntax', () => {
    expect(() => validateSafeRegex('(a+)+$')).toThrow();
    expect(() => validateSafeRegex('([a-z]+)*')).toThrow();
    expect(() => validateSafeRegex('(?<unclosed')).toThrow();
    expect(() => validateSafeRegex('a'.repeat(305))).toThrow();
  });

  it('never overwrites explicitly mapped columns unless overwriteMapped is true', () => {
    const preserved = runImportPipeline(
      {
        rawCells: { Title: 'B7074.OTHER MOMMY 2026 2D25G', Code: 'CUSTOM-99', Format: 'BD-50' },
        mapped: {
          title: 'B7074.OTHER MOMMY 2026 2D25G',
          catalogNumber: 'CUSTOM-99',
          format: 'BD-50',
        },
      },
      {
        extractors: DEFAULT_EXTRACTOR_CONFIG,
        cleaners: DEFAULT_CLEANER_CONFIG,
      },
    );

    expect(preserved.catalogNumber).toBe('CUSTOM-99');
    expect(preserved.format).toBe('BD-50');
  });

  it('normalizes currency values such as 25k and 25.000đ', () => {
    expect(parseCurrencyValue('25k')).toBe(25000);
    expect(parseCurrencyValue('25.000đ')).toBe(25000);
    expect(parseCurrencyValue('1,500,000 VND')).toBe(1500000);
    expect(parseCurrencyValue('')).toBeNull();
  });

  it('extracts homeCode via mapping or customRegex and applies batch defaults cleanly', () => {
    const withDefaults = runImportPipeline(
      {
        rawCells: { Title: 'B7074.OTHER MOMMY 2026 2D25G', Home: 'H-001' },
        mapped: {
          title: 'B7074.OTHER MOMMY 2026 2D25G',
          homeCode: 'H-001',
        },
      },
      {
        extractors: DEFAULT_EXTRACTOR_CONFIG,
        cleaners: DEFAULT_CLEANER_CONFIG,
        defaults: {
          homeCode: 'DEFAULT-HOME',
          format: '4K 66G',
          audioSpec: 'Dolby Atmos',
          edition: 'Batch Default Edition',
          price: 25000,
          overwriteExisting: false,
        },
      },
    );

    expect(withDefaults.homeCode).toBe('H-001');
    expect(withDefaults.catalogNumber).toBe('B7074');
    expect(withDefaults.format).toBe('2D 25G');
    expect(withDefaults.audioSpec).toBe('Dolby Atmos');
    expect(withDefaults.edition).toBe('Batch Default Edition');
    expect(withDefaults.price).toBe(25000);

    const overwritten = runImportPipeline(
      {
        rawCells: { Line: 'HOME-9 | B7074.OTHER MOMMY 2026 2D25G' },
        mapped: { title: 'B7074.OTHER MOMMY 2026 2D25G' },
      },
      {
        extractors: {
          ...DEFAULT_EXTRACTOR_CONFIG,
          customRegex: {
            enabled: true,
            sourceHeader: 'Line',
            pattern: '^(?<homeCode>HOME-\\d+)\\s*\\|\\s*(?<title>.+)$',
          },
        },
        cleaners: DEFAULT_CLEANER_CONFIG,
        defaults: {
          format: '4K 100G',
          releaseYear: 2025,
          overwriteExisting: true,
        },
      },
    );

    expect(overwritten.homeCode).toBe('HOME-9');
    expect(overwritten.format).toBe('4K 100G');
    expect(overwritten.releaseYear).toBe(2025);
  });
});
