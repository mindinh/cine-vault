import type {
  ImportCleanerConfig,
  ImportColumnKey,
  ImportDefaultsConfig,
  ImportExtractorConfig,
} from '@cine-vault/shared';

export const DEFAULT_EXTRACTOR_CONFIG: ImportExtractorConfig = {
  smartDiscTitle: {
    enabled: true,
    sourceKey: 'title',
    extractCatalogNumber: true,
    extractReleaseYear: true,
    extractVietnameseTitle: true,
    extractFormat: true,
    extractAudioSpec: true,
    extractEdition: true,
    overwriteMapped: false,
  },
};

export const DEFAULT_CLEANER_CONFIG: ImportCleanerConfig = {
  trimWhitespace: true,
  normalizeTitleCase: true,
  normalizeCurrency: true,
};

export interface PipelineInputRow {
  rawCells: Record<string, string>;
  mapped: Partial<Record<ImportColumnKey, string>>;
}

export interface PipelineOutputRow {
  rawTitle: string | null;
  title: string;
  originalTitle: string | null;
  vietnameseTitle: string | null;
  releaseYear: number | null;
  homeCode: string | null;
  catalogNumber: string | null;
  format: string | null;
  audioSpec: string | null;
  edition: string | null;
  price: number | null;
  fileSizeMb: number | null;
  notes: string | null;
  parseConfidence: 'high' | 'medium' | 'low';
  parseWarnings: string[];
}

const MAX_REGEX_LENGTH = 300;
const MAX_CELL_MATCH_LENGTH = 500;

export function validateSafeRegex(pattern: string): RegExp {
  const trimmed = pattern.trim();
  if (!trimmed) {
    throw new Error('Regex pattern must not be empty.');
  }
  if (trimmed.length > MAX_REGEX_LENGTH) {
    throw new Error(`Regex pattern exceeds maximum length (${MAX_REGEX_LENGTH}).`);
  }
  // Reject common catastrophic nested quantifier forms such as (a+)+, ([a-z]+)*, (.*)+
  const nestedQuantifierPattern = /\([^)]*[+*][^)]*\)\s*[+*{]/;
  if (nestedQuantifierPattern.test(trimmed)) {
    throw new Error('Regex pattern contains unsafe nested quantifiers.');
  }
  try {
    return new RegExp(trimmed, 'u');
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : 'Invalid regular expression.', {
      cause: err,
    });
  }
}

export function cleanWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function hasCaseLetters(value: string): { hasUpper: boolean; hasLower: boolean } {
  const letters = value.match(/\p{L}/gu) ?? [];
  let hasUpper = false;
  let hasLower = false;
  for (const ch of letters) {
    const upper = ch.toLocaleUpperCase('vi-VN');
    const lower = ch.toLocaleLowerCase('vi-VN');
    if (ch === upper && ch !== lower) hasUpper = true;
    if (ch === lower && ch !== upper) hasLower = true;
  }
  return { hasUpper, hasLower };
}

export function applyTitleCase(value: string): string {
  const trimmed = cleanWhitespace(value);
  if (!trimmed) return trimmed;
  const { hasUpper, hasLower } = hasCaseLetters(trimmed);
  // Preserve intentionally mixed-case strings
  if (hasUpper && hasLower) {
    return trimmed;
  }
  return trimmed
    .split(' ')
    .map((word) => {
      if (!word) return word;
      const chars = Array.from(word);
      const firstIdx = chars.findIndex((c) => /\p{L}|\p{N}/u.test(c));
      if (firstIdx === -1) return word;
      return chars
        .map((c, idx) =>
          idx === firstIdx ? c.toLocaleUpperCase('vi-VN') : c.toLocaleLowerCase('vi-VN'),
        )
        .join('');
    })
    .join(' ');
}

export function parseCurrencyValue(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const kMatch = trimmed.match(/^([0-9]+(?:[.,][0-9]+)?)\s*k$/i);
  if (kMatch?.[1]) {
    const num = Number.parseFloat(kMatch[1].replace(',', '.'));
    return Number.isFinite(num) && num >= 0 ? Math.round(num * 1000) : null;
  }
  const digits = trimmed.replace(/[^0-9]/g, '');
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parseOptionalInt(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9-]/g, '');
  if (!cleaned) return null;
  const parsed = Number.parseInt(cleaned, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

const VIETNAMESE_DIACRITIC_REGEX =
  /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]/u;

const AUDIO_KEYWORD_REGEX =
  /\b(TRUE-?HD|ATMOS|DTS(?:-?HD)?|DD\+?P?|LPCM|AAC|AC3|EAC3|DOLBY|VISION|HDR10\+?|[257]\.[01](?:\.\d)?)\b/i;

const EDITION_KEYWORD_REGEX =
  /\b(EXTENDED|UNRATED|IMAX|DIRECTOR'?S?\s*CUT|STEELBOOK|REMASTERED|CRITERION|THEATRICAL|FINAL\s*CUT|THUY[EẾ]T\s*MINH|PH[UỤ]\s*[ĐD][EỀ]|VIETSUB|L[OỒ]NG\s*TI[EẾ]NG)\b/i;

const COMPACT_FORMAT_REGEX = /\b(2D|3D|4K|UHD)\s*(25G|50G|66G|100G)\b/gi;
const DISC_FORMAT_REGEX =
  /\b(BD-?(?:25|50|66|100)|DVD-?[59]|4K\s*UHD|2160P|1080P|720P|REMUX|BLU-?RAY|WEB-?DL|WEBRIP|UHD|ISO)\b/gi;

function normalizeFormatToken(token: string): string {
  const compact = token.match(/^(2D|3D|4K|UHD)\s*(25G|50G|66G|100G)$/i);
  if (compact?.[1] && compact[2]) {
    return `${compact[1].toUpperCase()} ${compact[2].toUpperCase()}`;
  }
  const upper = token.trim().toUpperCase();
  if (upper === '2160P') return '4K';
  if (upper === '1080P') return '1080p';
  if (upper === '720P') return '720p';
  if (upper === 'REMUX') return 'Remux';
  if (/^BLU-?RAY$/i.test(upper)) return 'Blu-ray';
  if (/^WEB-?DL$/i.test(upper)) return 'WEB-DL';
  if (/^4K\s*UHD$/i.test(upper)) return '4K UHD';
  return cleanWhitespace(token);
}

function splitEnglishAndVietnamese(text: string): {
  title: string;
  vietnameseTitle: string | null;
} {
  const cleaned = cleanWhitespace(text);
  if (!cleaned) return { title: '', vietnameseTitle: null };

  // Explicit delimiter split first if left is ASCII and right has Vietnamese diacritics
  const delimMatch = cleaned.match(/^(.+?)\s+[-/|]\s+(.+)$/);
  if (delimMatch?.[1] && delimMatch[2]) {
    const left = delimMatch[1];
    const right = delimMatch[2];
    if (!VIETNAMESE_DIACRITIC_REGEX.test(left) && VIETNAMESE_DIACRITIC_REGEX.test(right)) {
      return { title: cleanWhitespace(left), vietnameseTitle: cleanWhitespace(right) };
    }
  }

  const tokens = cleaned.split(' ');
  const firstViIdx = tokens.findIndex((t) => VIETNAMESE_DIACRITIC_REGEX.test(t));
  if (firstViIdx > 0) {
    return {
      title: tokens.slice(0, firstViIdx).join(' '),
      vietnameseTitle: tokens.slice(firstViIdx).join(' '),
    };
  }

  return { title: cleaned, vietnameseTitle: null };
}

interface SmartParseResult {
  catalogNumber: string | null;
  title: string;
  vietnameseTitle: string | null;
  releaseYear: number | null;
  format: string | null;
  audioSpec: string | null;
  edition: string | null;
  notes: string | null;
  confidence: 'high' | 'medium' | 'low';
  warnings: string[];
}

export function parseSmartDiscTitle(rawInput: string): SmartParseResult {
  let working = cleanWhitespace(rawInput.slice(0, MAX_CELL_MATCH_LENGTH));
  const warnings: string[] = [];

  let catalogNumber: string | null = null;
  const catMatch = working.match(/^([A-Z]{1,4}\d{2,6}|[A-Z0-9]{2,8})\s*[.\-:]\s*(.+)$/i);
  if (catMatch?.[1] && catMatch[2]) {
    catalogNumber = catMatch[1].toUpperCase();
    working = cleanWhitespace(catMatch[2]);
  }

  const audioParts: string[] = [];
  const editionParts: string[] = [];
  const noteParts: string[] = [];

  working = working.replace(/\(([^)]+)\)|\[([^\]]+)\]/g, (_full, p1?: string, p2?: string) => {
    const inner = cleanWhitespace(p1 ?? p2 ?? '');
    if (!inner) return ' ';
    if (AUDIO_KEYWORD_REGEX.test(inner)) {
      audioParts.push(inner);
      return ' ';
    }
    if (EDITION_KEYWORD_REGEX.test(inner)) {
      editionParts.push(inner);
      return ' ';
    }
    noteParts.push(inner);
    return ' ';
  });
  working = cleanWhitespace(working);

  const formatParts: string[] = [];
  working = working.replace(COMPACT_FORMAT_REGEX, (match) => {
    formatParts.push(normalizeFormatToken(match));
    return ' ';
  });
  working = working.replace(DISC_FORMAT_REGEX, (match) => {
    formatParts.push(normalizeFormatToken(match));
    return ' ';
  });
  working = cleanWhitespace(working);

  // Release year extraction — prefer trailing / separator year when multiple 4-digit years exist
  let releaseYear: number | null = null;
  const yearMatches = Array.from(working.matchAll(/\b(19\d{2}|20\d{2})\b/g));
  let chosenYearMatch: RegExpMatchArray | null = null;

  if (yearMatches.length === 1) {
    chosenYearMatch = yearMatches[0] ?? null;
  } else if (yearMatches.length > 1) {
    // Prefer a year that has text after it (separator between original and Vietnamese title)
    // or otherwise the last non-leading year token
    const nonLeading = yearMatches.filter((m) => (m.index ?? 0) > 0);
    chosenYearMatch =
      nonLeading[nonLeading.length - 1] ?? yearMatches[yearMatches.length - 1] ?? null;
  }

  let title = '';
  let vietnameseTitle: string | null = null;

  if (chosenYearMatch?.[1] && chosenYearMatch.index !== undefined) {
    releaseYear = Number.parseInt(chosenYearMatch[1], 10);
    const left = cleanWhitespace(working.slice(0, chosenYearMatch.index));
    const right = cleanWhitespace(working.slice(chosenYearMatch.index + chosenYearMatch[0].length));

    if (left && right) {
      title = left;
      vietnameseTitle = right;
    } else if (left) {
      const split = splitEnglishAndVietnamese(left);
      title = split.title;
      vietnameseTitle = split.vietnameseTitle;
    } else if (right) {
      const split = splitEnglishAndVietnamese(right);
      title = split.title;
      vietnameseTitle = split.vietnameseTitle;
    }
  } else {
    warnings.push('missing_year');
    const split = splitEnglishAndVietnamese(working);
    title = split.title;
    vietnameseTitle = split.vietnameseTitle;
  }

  if (!title) {
    warnings.push('missing_title');
  }

  const format = formatParts.length > 0 ? Array.from(new Set(formatParts)).join(' ') : null;
  const audioSpec = audioParts.length > 0 ? audioParts.join(' · ') : null;
  const edition = editionParts.length > 0 ? editionParts.join(' · ') : null;
  const notes = noteParts.length > 0 ? noteParts.join(' · ') : null;

  const hasStructuredSignals = Boolean(catalogNumber || releaseYear || format || audioSpec);
  const confidence: 'high' | 'medium' | 'low' =
    title && releaseYear && (format || catalogNumber)
      ? 'high'
      : title && hasStructuredSignals
        ? 'medium'
        : 'low';

  return {
    catalogNumber,
    title,
    vietnameseTitle,
    releaseYear,
    format,
    audioSpec,
    edition,
    notes,
    confidence,
    warnings,
  };
}

export function runImportPipeline(
  input: PipelineInputRow,
  config: {
    extractors: ImportExtractorConfig;
    cleaners: ImportCleanerConfig;
    defaults?: ImportDefaultsConfig;
  },
): PipelineOutputRow {
  const { extractors, cleaners } = config;
  const rawTitleValue = input.mapped.title ? cleanWhitespace(input.mapped.title) : null;

  const fields: Partial<Record<ImportColumnKey, string>> = { ...input.mapped };
  const warnings: string[] = [];
  let confidence: 'high' | 'medium' | 'low' = 'high';

  const assignField = (key: ImportColumnKey, val: string | null | undefined, overwrite = false) => {
    if (!val || !val.trim()) return;
    if (overwrite || !fields[key]?.trim()) {
      fields[key] = val.trim();
    }
  };

  // 1. Optional Delimiter Split
  if (extractors.delimiterSplit?.enabled && extractors.delimiterSplit.sourceHeader) {
    const sourceText = input.rawCells[extractors.delimiterSplit.sourceHeader] ?? '';
    const delimiter = extractors.delimiterSplit.delimiter;
    if (sourceText && delimiter) {
      const parts = sourceText.split(delimiter).map((part) => part.trim());
      extractors.delimiterSplit.targets.forEach((targetKey, idx) => {
        if (targetKey && parts[idx]) {
          assignField(targetKey, parts[idx], targetKey === 'title');
        }
      });
    }
  }

  // 2. Optional Custom Named-Group Regex
  if (extractors.customRegex?.enabled && extractors.customRegex.sourceHeader) {
    const sourceText = (input.rawCells[extractors.customRegex.sourceHeader] ?? '').slice(
      0,
      MAX_CELL_MATCH_LENGTH,
    );
    if (sourceText && extractors.customRegex.pattern.trim()) {
      const regex = validateSafeRegex(extractors.customRegex.pattern);
      const match = regex.exec(sourceText);
      if (match?.groups) {
        const allowedKeys: ImportColumnKey[] = [
          'homeCode',
          'catalogNumber',
          'title',
          'originalTitle',
          'vietnameseTitle',
          'releaseYear',
          'format',
          'audioSpec',
          'edition',
          'price',
          'fileSizeMb',
          'notes',
        ];
        for (const key of allowedKeys) {
          const val = match.groups[key];
          if (val) {
            assignField(key, val, key === 'title');
          }
        }
      }
    }
  }

  // 3. Optional Smart Disc Title Extractor
  const smartCfg = extractors.smartDiscTitle;
  if (smartCfg?.enabled) {
    const sourceText =
      smartCfg.sourceKey === 'title'
        ? (fields.title ?? '')
        : (input.rawCells[smartCfg.sourceKey] ?? fields.title ?? '');
    if (sourceText.trim()) {
      const parsed = parseSmartDiscTitle(sourceText);
      if (parsed.title) {
        fields.title = parsed.title;
      }
      if (smartCfg.extractCatalogNumber) {
        assignField('catalogNumber', parsed.catalogNumber, smartCfg.overwriteMapped);
      }
      if (smartCfg.extractReleaseYear && parsed.releaseYear !== null) {
        assignField('releaseYear', String(parsed.releaseYear), smartCfg.overwriteMapped);
      }
      if (smartCfg.extractVietnameseTitle) {
        assignField('vietnameseTitle', parsed.vietnameseTitle, smartCfg.overwriteMapped);
      }
      if (smartCfg.extractFormat) {
        assignField('format', parsed.format, smartCfg.overwriteMapped);
      }
      if (smartCfg.extractAudioSpec) {
        assignField('audioSpec', parsed.audioSpec, smartCfg.overwriteMapped);
      }
      if (smartCfg.extractEdition) {
        assignField('edition', parsed.edition, smartCfg.overwriteMapped);
      }
      if (parsed.notes) {
        assignField('notes', parsed.notes, false);
      }
      confidence = parsed.confidence;
      warnings.push(...parsed.warnings);
    }
  }

  // 4. Cleaners
  const applyClean = (val: string | undefined, titleCase = false): string | null => {
    if (!val) return null;
    let next = cleaners.trimWhitespace ? cleanWhitespace(val) : val.trim();
    if (!next) return null;
    if (titleCase && cleaners.normalizeTitleCase) {
      next = applyTitleCase(next);
    }
    return next;
  };

  const title = applyClean(fields.title, true) ?? '';
  const originalTitle = applyClean(fields.originalTitle, true);
  const vietnameseTitle = applyClean(fields.vietnameseTitle, true);
  let homeCode = applyClean(fields.homeCode, false);
  let catalogNumber = applyClean(fields.catalogNumber, false);
  let format = applyClean(fields.format, false);
  let audioSpec = applyClean(fields.audioSpec, false);
  let edition = applyClean(fields.edition, false);
  let notes = applyClean(fields.notes, false);

  const rawYear = fields.releaseYear ? parseOptionalInt(fields.releaseYear) : null;
  let releaseYear = rawYear && rawYear >= 1800 && rawYear <= 9999 ? rawYear : null;

  let price = fields.price
    ? cleaners.normalizeCurrency
      ? parseCurrencyValue(fields.price)
      : parseOptionalInt(fields.price)
    : null;
  const rawSize = fields.fileSizeMb ? parseOptionalInt(fields.fileSizeMb) : null;
  let fileSizeMb = rawSize !== null && rawSize >= 0 ? rawSize : null;

  // 5. Batch defaults (fill missing cells or overwrite when explicitly enabled)
  if (config.defaults) {
    const overwrite = Boolean(config.defaults.overwriteExisting);
    const applyStringDefault = (current: string | null, fallback?: string): string | null => {
      const cleaned = fallback?.trim();
      if (!cleaned) return current;
      return overwrite || !current ? cleaned : current;
    };
    const applyIntDefault = (
      current: number | null,
      fallback: number | null | undefined,
      min: number,
      max = Number.MAX_SAFE_INTEGER,
    ): number | null => {
      if (fallback === null || fallback === undefined || !Number.isFinite(fallback)) {
        return current;
      }
      const truncated = Math.trunc(fallback);
      if (truncated < min || truncated > max) return current;
      return overwrite || current === null ? truncated : current;
    };

    homeCode = applyStringDefault(homeCode, config.defaults.homeCode);
    catalogNumber = applyStringDefault(catalogNumber, config.defaults.catalogNumber);
    format = applyStringDefault(format, config.defaults.format);
    audioSpec = applyStringDefault(audioSpec, config.defaults.audioSpec);
    edition = applyStringDefault(edition, config.defaults.edition);
    notes = applyStringDefault(notes, config.defaults.notes);
    releaseYear = applyIntDefault(releaseYear, config.defaults.releaseYear, 1800, 9999);
    price = applyIntDefault(price, config.defaults.price, 0);
    fileSizeMb = applyIntDefault(fileSizeMb, config.defaults.fileSizeMb, 0);
  }

  const finalWarnings = Array.from(new Set(warnings)).filter(
    (w) => !(w === 'missing_year' && releaseYear !== null),
  );
  if (title && releaseYear !== null && (format || catalogNumber || homeCode)) {
    confidence = 'high';
  }

  return {
    rawTitle: rawTitleValue,
    title,
    originalTitle,
    vietnameseTitle,
    releaseYear,
    homeCode,
    catalogNumber,
    format,
    audioSpec,
    edition,
    price,
    fileSizeMb,
    notes,
    parseConfidence: confidence,
    parseWarnings: finalWarnings,
  };
}
